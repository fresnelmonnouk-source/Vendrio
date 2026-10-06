// Helpers de présentation partagés par les écrans voyages (dates FR, durée, compte à rebours).

export const DAY_MS = 86400000;

export const fmtDay = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

// « 15 – 27 juin » quand le mois est commun, sinon « 28 juin – 3 juil. ».
export const fmtRange = (start: string, end: string) => {
  const a = new Date(start);
  const b = new Date(end);
  if (a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()) {
    return `${a.getDate()} – ${fmtDay(end)}`;
  }
  return `${fmtDay(start)} – ${fmtDay(end)}`;
};

// Nombre de nuits entre deux dates (15 → 19 juin = 4 nuits). Le nombre de jours vaut nuits + 1.
export const diffDays = (a: string, b: string) =>
  Math.ceil((new Date(b).getTime() - new Date(a).getTime()) / DAY_MS);

export const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

// « Lun 15 juin » (jour de semaine abrégé, sans point).
export const fmtDow = (iso: string) =>
  cap(
    new Date(iso)
      .toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'long' })
      .replace('.', ''),
  );

// « 13:35 » (heure locale du téléphone).
export const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

// « 1 160 € » : symbole pour EUR/USD/GBP, code ISO sinon.
const SYMBOLS: Record<string, string> = { EUR: '€', USD: '$', GBP: '£' };
export const fmtAmount = (amount: number | string, currency?: string) => {
  const n = typeof amount === 'string' ? parseFloat(amount) : amount;
  const txt = Number.isFinite(n)
    ? n.toLocaleString('fr-FR', { maximumFractionDigits: 2 })
    : String(amount);
  const cur = (currency ?? 'EUR').toUpperCase();
  return `${txt} ${SYMBOLS[cur] ?? cur}`;
};

// Couleurs fixes posées sur une photo (lisibles dans les 2 thèmes grâce au voile sombre).
export const onPhoto = {
  text: '#F3EFE7',
  sub: '#D6D3CB',
  scrim: 'rgba(14,15,18,0.55)',
} as const;

// Durée ISO 8601 (PT13H50M) → « 13 h 50 ».
export const fmtDuration = (iso: string) => {
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?/);
  if (!m) return iso;
  const h = m[1] ? `${m[1]} h` : '';
  const min = m[2] ? (m[1] ? ` ${m[2].padStart(2, '0')}` : `${m[2]} min`) : '';
  return `${h}${min}`.trim();
};
