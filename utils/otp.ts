// Saisie d'un code à usage unique réparti sur N cases (inscription, récupération de mot de passe).
export const OTP_LENGTH = 8;

export interface OtpResult {
  code: string[];
  /** Case à focaliser ensuite (null = ne pas bouger). */
  focus: number | null;
}

/**
 * Applique le texte reçu par la case `index` :
 * - vide → efface la case ;
 * - 1 ou 2 chiffres → garde le DERNIER (taper dans une case déjà remplie la remplace, au lieu de
 *   déclencher un faux « collage » qui écrasait les cases voisines) ;
 * - 3 chiffres ou plus → collage / autofill SMS : remplit à partir de la première case.
 */
export function applyOtpInput(code: string[], text: string, index: number): OtpResult {
  const digits = text.replace(/\D/g, '');
  const next = [...code];

  if (digits.length === 0) {
    next[index] = '';
    return { code: next, focus: null };
  }

  if (digits.length > 2) {
    const pasted = digits.slice(0, OTP_LENGTH).split('');
    pasted.forEach((char, i) => {
      next[i] = char;
    });
    return { code: next, focus: Math.min(pasted.length, OTP_LENGTH - 1) };
  }

  next[index] = digits[digits.length - 1];
  return { code: next, focus: index < OTP_LENGTH - 1 ? index + 1 : null };
}
