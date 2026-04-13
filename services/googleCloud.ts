import { Platform } from 'react-native';

const MOCK_DELAY = 1500;

export const translateText = async (text: string, targetLanguage: string): Promise<string> => {
  // TODO: Use true Google Cloud Translation API via Edge Function or direct REST
  return new Promise((resolve) => {
    setTimeout(() => {
      const lowerText = text.toLowerCase();
      
      const responses: Record<string, Record<string, string>> = {
        'fr': { hello: 'Bonjour', thanks: 'Merci', toilet: 'Où sont les toilettes ?', price: 'Combien ça coûte ?' },
        'ja': { hello: 'こんにちは (Konnichiwa)', thanks: 'ありがとう (Arigato)', toilet: 'トイレはどこですか', price: 'いくらですか (Ikura desu ka)' },
        'en': { hello: 'Hello', thanks: 'Thank you', toilet: 'Where is the bathroom?', price: 'How much is it?' },
        'es': { hello: 'Hola', thanks: 'Gracias', toilet: '¿Dónde está el baño?', price: '¿Cuánto cuesta?' },
        'it': { hello: 'Ciao', thanks: 'Grazie', toilet: 'Dove si trova il bagno?', price: 'Quanto costa?' },
        'de': { hello: 'Hallo', thanks: 'Danke', toilet: 'Wo ist die Toilette?', price: 'Was kostet das?' },
        'pt': { hello: 'Olá', thanks: 'Obrigado', toilet: 'Onde fica o banheiro?', price: 'Quanto custa?' },
        'zh': { hello: '你好 (Nǐ hǎo)', thanks: '谢谢 (Xièxiè)', toilet: '厕所在哪里 (Cèsuǒ zài nǎlǐ)', price: '多少钱 (Duōshǎo qián)' },
        'ko': { hello: '안녕하세요 (Annyeong)', thanks: '감사합니다 (Gamsaham)', toilet: '화장실이 어디예요?', price: '얼마예요? (Eolmayeyo)' },
        'ru': { hello: 'Привет', thanks: 'Спасибо', toilet: 'Где находится туалет?', price: 'Сколько это стоит?' },
        'ar': { hello: 'مرحبا', thanks: 'شكرا', toilet: 'أين الحمام؟', price: 'بكم هذا؟' }
      };

      const lang = responses[targetLanguage] || responses['en'];
      
      if (lowerText.includes('bonjour') || lowerText.includes('hello')) return resolve(lang.hello);
      if (lowerText.includes('merci') || lowerText.includes('thank')) return resolve(lang.thanks);
      if (lowerText.includes('toilet')) return resolve(lang.toilet);
      if (lowerText.includes('combien') || lowerText.includes('much') || lowerText.includes('prix') || lowerText.includes('cost')) return resolve(lang.price);
      
      resolve(`[${targetLanguage.toUpperCase()}] ${text}`);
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
