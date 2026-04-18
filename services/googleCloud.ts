import * as FileSystem from 'expo-file-system';
import { supabase } from './supabase';


export const translateText = async (text: string, targetLanguage: string): Promise<string> => {
  try {
    const { data, error } = await supabase.functions.invoke('kiko-processor', {
      body: { 
        action: 'translate',
        text,
        targetLanguage
      },
    });

    if (error) {
      const status = (error as any).status || 'Unknown Status';
      const context = (error as any).context;
      let detail = '';
      if (context && typeof context.json === 'function') {
        try { detail = JSON.stringify(await context.json()); } catch (_) {}
      }
      console.error(`[GoogleCloudService] Function Error Status: ${status}${detail ? ' | Detail: ' + detail : ''}`, error);
      throw error;
    }
    return data.translatedText || text;
  } catch (error: any) {
    const msg = error.message || String(error);
    console.error('[GoogleCloudService] Erreur translation final:', msg);
    return `[${targetLanguage.toUpperCase()}] ${text}`;
  }
};

export const transcribeAudio = async (audioUri: string): Promise<string> => {
  try {
    const audio_base64 = await FileSystem.readAsStringAsync(audioUri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    const { data, error } = await supabase.functions.invoke('kiko-processor', {
      body: {
        action: 'transcribe',
        audio_base64,
      },
    });

    if (error) {
      const context = (error as any).context;
      let detail = '';
      if (context && typeof context.json === 'function') {
        try { detail = JSON.stringify(await context.json()); } catch (_) {}
      }
      console.error(`[GoogleCloudService] Erreur transcription detail: ${detail || error.message}`);
      throw error;
    }
    return data.transcription || "";
  } catch (error: any) {
    console.error('[GoogleCloudService] Erreur transcription:', error.message);
    return "Attention : Transcription impossible.";
  }
};

export const synthesizeSpeech = async (
  text: string,
  targetLanguage: string,
): Promise<string | null> => {
  // Utilisation d'une API publique (TTS) pour la démo V1 afin d'avoir une vraie sortie audio
  return new Promise((resolve) => {
    const encoded = encodeURIComponent(text);
    // client=tw-ob est un trick connu pour accéder au TTS public de Google Translate
    const audioUrl = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encoded}&tl=${targetLanguage}&client=tw-ob`;
    resolve(audioUrl);
  });
};

export const translateImageOCR = async (
  imageBase64: string,
  targetLanguage: string,
): Promise<{ source: string; translated: string }> => {
  try {
    // 1. Détection du texte via Vision API (Action OCR de kiko-processor)
    const { data: ocrData, error: ocrError } = await supabase.functions.invoke('kiko-processor', {
      body: { 
        action: 'ocr',
        audio_base64: imageBase64
      },
    });

    if (ocrError) throw ocrError;
    const sourceText = ocrData.text || "";

    if (!sourceText) return { source: "", translated: "" };

    // 2. Traduction du texte détecté
    const translatedText = await translateText(sourceText, targetLanguage);

    return {
      source: sourceText,
      translated: translatedText,
    };
  } catch (error: any) {
    console.error('[GoogleCloudService] Erreur OCR:', error.message);
    return {
      source: "Erreur de lecture",
      translated: "Traduction impossible",
    };
  }
};
