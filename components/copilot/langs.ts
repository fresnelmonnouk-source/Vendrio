export interface Lang {
  code: string;
  /** Nom français (listes, libellés d'accessibilité). */
  name: string;
  /** Nom natif (pastilles de la traduction vocale). */
  native: string;
}

export const LANGUAGES: Lang[] = [
  { code: 'fr', name: 'Français', native: 'Français' },
  { code: 'ja', name: 'Japonais', native: '日本語' },
  { code: 'en', name: 'Anglais', native: 'English' },
  { code: 'es', name: 'Espagnol', native: 'Español' },
  { code: 'it', name: 'Italien', native: 'Italiano' },
  { code: 'de', name: 'Allemand', native: 'Deutsch' },
  { code: 'pt', name: 'Portugais', native: 'Português' },
  { code: 'zh', name: 'Chinois', native: '中文' },
  { code: 'ko', name: 'Coréen', native: '한국어' },
  { code: 'ru', name: 'Russe', native: 'Русский' },
  { code: 'ar', name: 'Arabe', native: 'العربية' },
];

export const getLangName = (code: string) =>
  LANGUAGES.find((l) => l.code === code)?.name ?? code.toUpperCase();

export const getLangNative = (code: string) =>
  LANGUAGES.find((l) => l.code === code)?.native ?? code.toUpperCase();
