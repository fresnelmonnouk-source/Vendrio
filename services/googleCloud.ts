import { Platform } from 'react-native';

const MOCK_DELAY = 1500;

export const translateText = async (text: string, targetLanguage: string): Promise<string> => {
  // TODO: Use true Google Cloud Translation API via Edge Function or direct REST
  return new Promise((resolve) => {
    setTimeout(() => {
      const lowerText = text.toLowerCase();

      const responses: Record<string, Record<string, string>> = {
        fr: {
          hello: 'Bonjour',
          thanks: 'Merci',
          toilet: 'Où sont les toilettes ?',
          price: 'Combien ça coûte ?',
          help: "J'ai besoin d'aide",
          station: 'Où se trouve la gare ?',
          meal: "C'était un excellent repas",
          bill: "L'addition s'il vous plaît",
          understand: 'Je ne comprends pas',
        },
        ja: {
          hello: 'こんにちは (Konnichiwa)',
          thanks: 'ありがとう (Arigato)',
          toilet: 'トイレはどこですか (Toire wa doko desu ka)',
          price: 'いくらですか (Ikura desu ka)',
          help: '助けてください (Tasukete kudasai)',
          station: '駅はどこですか (Eki wa doko desu ka)',
          meal: 'とても美味しかったです (Oishikatta desu)',
          bill: 'お会計をお願いします (O-kaikei o onegaishimasu)',
          understand: 'わかりません (Wakarimasen)',
        },
        en: {
          hello: 'Hello',
          thanks: 'Thank you',
          toilet: 'Where is the bathroom?',
          price: 'How much is it?',
          help: 'I need help',
          station: 'Where is the station?',
          meal: 'That was an excellent meal',
          bill: 'The check, please',
          understand: 'I do not understand',
        },
        es: {
          hello: 'Hola',
          thanks: 'Gracias',
          toilet: '¿Dónde está el baño?',
          price: '¿Cuánto cuesta?',
          help: 'Necesito ayuda',
          station: '¿Dónde está la estación?',
          meal: 'Fue una comida excelente',
          bill: 'La cuenta, por favor',
          understand: 'No entiendo',
        },
        it: {
          hello: 'Ciao',
          thanks: 'Grazie',
          toilet: 'Dove si trova il bagno?',
          price: 'Quanto costa?',
          help: 'Ho bisogno di aiuto',
          station: "Dov'è la stazione?",
          meal: 'È stato un pasto eccellente',
          bill: 'Il conto, per favore',
          understand: 'Non capisco',
        },
        de: {
          hello: 'Hallo',
          thanks: 'Danke',
          toilet: 'Wo ist die Toilette?',
          price: 'Was kostet das?',
          help: 'Ich brauche Hilfe',
          station: 'Wo ist der Bahnhof?',
          meal: 'Das war eine ausgezeichnete Mahlzeit',
          bill: 'Die Rechnung, bitte',
          understand: 'Ich verstehe nicht',
        },
        pt: {
          hello: 'Olá',
          thanks: 'Obrigado',
          toilet: 'Onde fica o banheiro?',
          price: 'Quanto custa?',
          help: 'Preciso de ajuda',
          station: 'Onde fica a estação?',
          meal: 'Foi uma refeição excelente',
          bill: 'A conta, por favor',
          understand: 'Não entendo',
        },
        zh: {
          hello: '你好 (Nǐ hǎo)',
          thanks: '谢谢 (Xièxiè)',
          toilet: '厕所在哪里 (Cèsuǒ zài nǎlǐ)',
          price: '多少钱 (Duōshǎo qián)',
          help: '我 red 需帮助 (Wǒ xūyào bāngzhù)',
          station: '火车站在哪里 (Huǒchē zhàn zài nǎlǐ)',
          meal: '这是一顿美餐 (Zhè shì yī dùn měicān)',
          bill: '请结账 (Qǐng jiézhàng)',
          understand: '我不明白 (Wǒ bù míngbái)',
        },
        ko: {
          hello: '안녕하세요 (Annyeong)',
          thanks: '감사합니다 (Gamsaham)',
          toilet: '화장실이 어디예요? (Hwajangsil-i eodi-yeyo?)',
          price: '얼마예요? (Eolmayeyo?)',
          help: '도움이 필요해요 (Doum-i pil-yohaeyo)',
          station: '역이 어디예요? (Yeog-i eodi-yeyo?)',
          meal: '정말 맛있었어요 (Jeongmal mas-iss-eoss-eoyo)',
          bill: '계산서 주세요 (Gyesanseo juseyo)',
          understand: '이해하지 못해요 (Ihaehaji moshaeyo)',
        },
        ru: {
          hello: 'Привет',
          thanks: 'Спасибо',
          toilet: 'Где находится туалет?',
          price: 'Сколько это стоит?',
          help: 'Мне нужна помощь',
          station: 'Где вокзал?',
          meal: 'Это была отличная еда',
          bill: 'Счет, пожалуйста',
          understand: 'Я не понимаю',
        },
        ar: {
          hello: 'مرحبا (Marhaba)',
          thanks: 'شكرا (Shukran)',
          toilet: 'أين الحمام؟ (Ayn al-hammam?)',
          price: 'بكم هذا؟ (Bikam hadha?)',
          help: "أحتاج إلى مساعدة (Ahtaju ila musaa'ada)",
          station: 'أين المحطة؟ (Ayn al-mahatta?)',
          meal: 'كانت وجبة ممتازة (Kanat wajba mumtaza)',
          bill: 'الحساب من فضلك (Al-hisab min fadlak)',
          understand: 'أنا لا أفهم (Ana la afham)',
        },
      };

      const lang = responses[targetLanguage] || responses['en'];

      if (
        lowerText.includes('bonjour') ||
        lowerText.includes('hello') ||
        lowerText.includes('salut')
      )
        return resolve(lang.hello);
      if (lowerText.includes('merci') || lowerText.includes('thank')) return resolve(lang.thanks);
      if (lowerText.includes('toilet') || lowerText.includes('bain')) return resolve(lang.toilet);
      if (
        lowerText.includes('combien') ||
        lowerText.includes('much') ||
        lowerText.includes('prix') ||
        lowerText.includes('cost')
      )
        return resolve(lang.price);
      if (lowerText.includes('aide') || lowerText.includes('help')) return resolve(lang.help);
      if (lowerText.includes('gare') || lowerText.includes('station')) return resolve(lang.station);
      if (lowerText.includes('repas') || lowerText.includes('meal')) return resolve(lang.meal);
      if (
        lowerText.includes('addition') ||
        lowerText.includes('bill') ||
        lowerText.includes('check')
      )
        return resolve(lang.bill);
      if (lowerText.includes('comprends pas') || lowerText.includes('understand'))
        return resolve(lang.understand);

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
        'Combien coûte ce souvenir ?',
        "Merci pour l'excellent repas.",
        'Où sont les toilettes publiques ?',
      ];
      const randomPhrase = mockPhrases[Math.floor(Math.random() * mockPhrases.length)];
      resolve(randomPhrase);
    }, MOCK_DELAY + 1000);
  });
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
  imageUri: string,
  targetLanguage: string,
): Promise<{ source: string; translated: string }> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const mockPool = [
        {
          source: 'MENU\n- Ramens au porc épicé\n- Sushi assortiment\n- Thé vert',
          translations: {
            en: 'MENU\n- Spicy Pork Ramen\n- Sushi Assortment\n- Green Tea',
            ja: 'メニュー\n- 辛口豚骨ラーメン\n- 寿司の盛り合わせ\n- 緑茶',
            es: 'MENÚ\n- Ramen de cerdo picante\n- Surtido de sushi\n- Té verde',
            it: 'MENU\n- Ramen di maiale piccante\n- Assortimento di sushi\n- Tè verde',
            de: 'MENÜ\n- Würziges Schweine-Ramen\n- Sushi-Sortiment\n- Grüner Tee',
            zh: '菜单\n- 辣味猪肉拉面\n- 寿司拼盘\n- 绿茶',
            ko: '메뉴\n- 매운 돼지고기 라면\n- 초밥 세트\n- 녹차',
            ru: 'МЕНЮ\n- Острый рамен со свининой\n- Набор суши\n- Зеленый чай',
          },
        },
        {
          source: 'SORTIE DE SECOURS\nNe pas encombrer',
          translations: {
            en: 'EMERGENCY EXIT\nDo not obstruct',
            ja: '非常口\n物を置かないでください',
            es: 'SALIDA DE EMERGENCIA\nNo obstruir',
            it: 'USCITA DI EMERGENZA\nNon ostruire',
            de: 'NOTAUSGANG\nFreihalten',
            zh: '紧急出口\n请勿阻塞',
            ko: '비상구\n물건을 적재하지 마십시오',
            ru: 'ЗАПАСНЫЙ ВЫХОД\nНе загромождать',
          },
        },
        {
          source: 'ARRÊT DE BUS\nLigne 42 - Centre Ville',
          translations: {
            en: 'BUS STOP\nLine 42 - City Center',
            ja: 'バス停\n42番線 - 市内中心部',
            es: 'PARADA DE AUTOBÚS\nLínea 42 - Centro Ciudad',
            it: 'FERMATA AUTOBUS\nLinea 42 - Centro Città',
            de: 'BUSHALTESTELLE\nLinie 42 - Stadtzentrum',
            zh: '公共汽车站\n42路 - 市中心',
            ko: '버스 정류장\n42번 노선 - 시내 중심',
            ru: 'АВТОБУСНАЯ ОСТАНОВКА\nМаршрут 42 - Центр города',
          },
        },
        {
          source: 'ATTENTION\nSol glissant',
          translations: {
            en: 'CAUTION\nSlippery surface',
            ja: '注意\n足元に注意してください',
            es: 'ATENCIÓN\nSuelo resbaladizo',
            it: 'ATTENZIONE\nPavimento scivoloso',
            de: 'ACHTUNG\nAnrutschgefahr',
            zh: '警告\n地面湿滑',
            ko: '주의\n바닥 미끄러움',
            ru: 'ВНИМАНИЕ\nСкользкий пол',
          },
        },
      ];

      const item = mockPool[Math.floor(Math.random() * mockPool.length)];

      // Select the translation based on target language
      // Fallback to English if not in our predefined translations
      const translation =
        item.translations[targetLanguage as keyof typeof item.translations] || item.translations.en;

      resolve({
        source: item.source,
        translated: translation,
      });
    }, MOCK_DELAY + 2000);
  });
};
