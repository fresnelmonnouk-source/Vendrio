// Helper LLM partagé — DeepSeek (principal) avec fallback Claude (secours).
// Observabilité : log du provider réellement utilisé + provider renvoyé à l'appelant
// (à exposer via le header X-LLM-Provider). Visible dans Supabase → Edge Functions → Logs.

const DEEPSEEK_API_KEY = Deno.env.get('DEEPSEEK_API_KEY');
const ANTHROPIC_API_KEY = Deno.env.get('ANTHROPIC_API_KEY');

export type LLMProvider = 'deepseek' | 'claude';

export interface LLMResult {
  text: string;
  provider: LLMProvider;
}

export interface LLMOptions {
  prompt: string;
  /** Sortie attendue en JSON (active json_object côté DeepSeek + nettoyage des fences). */
  json?: boolean;
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
  /** Modèle Claude utilisé UNIQUEMENT en fallback (parité avec l'existant). */
  claudeModel?: string;
  /** Tag pour les logs (nom de la fonction appelante). */
  tag?: string;
}

const DEEPSEEK_MODEL = 'deepseek-chat';

/** Retire d'éventuelles balises markdown ```json ... ``` autour d'une réponse JSON. */
function stripFences(raw: string): string {
  return raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

async function callDeepSeek(opts: Required<Pick<LLMOptions, 'prompt'>> & LLMOptions): Promise<string> {
  const { prompt, json, maxTokens = 2048, temperature, timeoutMs = 55_000 } = opts;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${DEEPSEEK_API_KEY}`,
      },
      body: JSON.stringify({
        model: DEEPSEEK_MODEL,
        max_tokens: maxTokens,
        ...(temperature !== undefined ? { temperature } : {}),
        ...(json ? { response_format: { type: 'json_object' } } : {}),
        messages: [{ role: 'user', content: prompt }],
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`DeepSeek ${res.status}: ${errText.slice(0, 120)}`);
    }
    const data = await res.json();
    const text = data.choices?.[0]?.message?.content?.trim() ?? '';
    if (!text) throw new Error('DeepSeek: réponse vide');
    return json ? stripFences(text) : text;
  } finally {
    clearTimeout(timer);
  }
}

async function callClaude(opts: Required<Pick<LLMOptions, 'prompt'>> & LLMOptions): Promise<string> {
  const { prompt, json, maxTokens = 2048, temperature, timeoutMs = 55_000, claudeModel = 'claude-3-haiku-20240307' } = opts;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY as string,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: claudeModel,
        max_tokens: maxTokens,
        ...(temperature !== undefined ? { temperature } : {}),
        messages: [{ role: 'user', content: prompt }],
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Claude ${res.status}: ${errText.slice(0, 120)}`);
    }
    const data = await res.json();
    const text = data.content?.[0]?.text?.trim() ?? '';
    if (!text) throw new Error('Claude: réponse vide');
    return json ? stripFences(text) : text;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Appelle le LLM : DeepSeek d'abord, bascule sur Claude si DeepSeek échoue/indisponible.
 * Log systématiquement le provider réellement utilisé.
 */
export async function callLLM(opts: LLMOptions): Promise<LLMResult> {
  const tag = opts.tag ?? 'llm';

  if (DEEPSEEK_API_KEY) {
    try {
      const text = await callDeepSeek(opts);
      console.log(`[${tag}] LLM provider=deepseek ✓`);
      return { text, provider: 'deepseek' };
    } catch (e) {
      console.warn(`[${tag}] DeepSeek KO (${(e as Error).message}) → fallback Claude`);
    }
  }

  if (ANTHROPIC_API_KEY) {
    const text = await callClaude(opts);
    console.log(`[${tag}] LLM provider=claude (fallback) ✓`);
    return { text, provider: 'claude' };
  }

  throw new Error('Aucun LLM disponible : poser DEEPSEEK_API_KEY (et/ou ANTHROPIC_API_KEY) dans les secrets.');
}
