import { Platform } from 'react-native';

const MOCK_DELAY = 1500;

export const translateText = async (text: string, targetLanguage: string): Promise<string> => {
  // TODO: Use true Google Cloud Translation API via Edge Function or direct REST
  // For now, return a mock based on the target language to keep the UI fluid 
  return new Promise((resolve) => {
    setTimeout(() => {
      if (text.toLowerCase().includes('bonjour')) return resolve(targetLanguage === 'ja' ? 'こんにちは (Konnichiwa)' : 'Hello');
      if (text.toLowerCase().includes('merci')) return resolve(targetLanguage === 'ja' ? 'ありがとう (Arigato)' : 'Thank you');
      if (text.toLowerCase().includes('combien')) return resolve(targetLanguage === 'ja' ? 'いくらですか (Ikura desu ka)' : 'How much is it?');
      if (text.toLowerCase().includes('toilettes')) return resolve(targetLanguage === 'ja' ? 'トイレはどこですか (Toire wa doko desu ka)' : 'Where are the toilets?');
      if (text.toLowerCase().includes('gare')) return resolve(targetLanguage === 'ja' ? '駅はどこですか (Eki wa doko desu ka)' : 'Where is the station?');
      
      resolve(`[Mock Translation in ${targetLanguage}]: ${text}`);
    }, MOCK_DELAY);
  });
};

export const transcribeAudio = async (audioUri: string): Promise<string> => {
  // TODO: Use true Google Cloud Speech-To-Text API via Edge Function or direct REST
  // Currently, audio content is not sent anywhere. We mock transcription to visualize UI.
  return new Promise((resolve) => {
    setTimeout(() => {
      const mockPhrases = [
        "Bonjour, où se trouve la gare s'il vous plaît ?",
        "Combien coûte ce souvenir ?",
        "Merci pour l'excellent repas.",
        "Où sont les toilettes publiques ?"
      ];
      const randomPhrase = mockPhrases[Math.floor(Math.random() * mockPhrases.length)];
      resolve(randomPhrase);
    }, MOCK_DELAY + 1000);
  });
};

export const synthesizeSpeech = async (text: string, targetLanguage: string): Promise<string | null> => {
  // Utilisation d'une API publique (TTS) pour la démo V1 afin d'avoir une vraie sortie audio
  return new Promise((resolve) => {
    const encoded = encodeURIComponent(text);
    // client=tw-ob est un trick connu pour accéder au TTS public de Google Translate
    const audioUrl = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encoded}&tl=${targetLanguage}&client=tw-ob`;
    resolve(audioUrl);
  });
};

export const translateImageOCR = async (imageUri: string, targetLanguage: string): Promise<{ source: string, translated: string }> => {
  // TODO: Use true Google Cloud Vision API for OCR + Translation
  // Currently mocked to simulate photo scanning
  return new Promise((resolve) => {
    setTimeout(() => {
      const mockResults = [
        { source: "MENU\n- Ramens au porc épicé\n- Sushi assortiment\n- Thé vert", translated: "MENU\n- Spicy Pork Ramen\n- Sushi Assortment\n- Green Tea" },
        { source: "Interdit de stationner\nRisque de fourrière", translated: "No parking\nTow-away zone" },
        { source: "Avertissement:\nL'eau de cette fontaine n'est pas potable.", translated: "Warning:\nThe water from this fountain is not drinkable." }
      ];
      const randomResult = mockResults[Math.floor(Math.random() * mockResults.length)];
      resolve(randomResult);
    }, MOCK_DELAY + 2000);
  });
};
