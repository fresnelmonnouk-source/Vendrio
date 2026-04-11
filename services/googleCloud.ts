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
  // TODO: Use true Google Cloud Text-To-Speech API returning audio content
  return new Promise((resolve) => {
    setTimeout(() => {
      // In a real implementation this returns base64 or a url to the audio file
      resolve("mock_audio_url_or_base64");
    }, MOCK_DELAY);
  });
};
