import { applyOtpInput, OTP_LENGTH } from '../otp';

const empty = Array(OTP_LENGTH).fill('');
const filled = ['1', '2', '3', '4', '5', '6', '7', '8'];

describe('applyOtpInput', () => {
  it('une frappe remplit la case et passe à la suivante', () => {
    const r = applyOtpInput(empty, '5', 0);
    expect(r.code[0]).toBe('5');
    expect(r.focus).toBe(1);
  });

  it('taper dans une case déjà remplie la remplace sans toucher aux voisines (régression I-3)', () => {
    const r = applyOtpInput(filled, '19', 0);
    expect(r.code).toEqual(['9', '2', '3', '4', '5', '6', '7', '8']);
  });

  it('un collage de 8 chiffres remplit tout et focalise la dernière case', () => {
    const r = applyOtpInput(empty, '12345678', 3);
    expect(r.code.join('')).toBe('12345678');
    expect(r.focus).toBe(7);
  });

  it('ignore les séparateurs lors du collage', () => {
    expect(applyOtpInput(empty, '1234 5678', 0).code.join('')).toBe('12345678');
  });

  it('un collage partiel focalise la prochaine case vide', () => {
    const r = applyOtpInput(empty, '123', 0);
    expect(r.code.join('')).toBe('123');
    expect(r.focus).toBe(3);
  });

  it("l'effacement vide la case sans déplacer le focus", () => {
    const r = applyOtpInput(filled, '', 2);
    expect(r.code[2]).toBe('');
    expect(r.focus).toBeNull();
  });

  it('ignore les caractères non numériques', () => {
    expect(applyOtpInput(empty, 'a', 0).code[0]).toBe('');
  });

  it('la dernière case ne déplace pas le focus', () => {
    expect(applyOtpInput(empty, '4', 7).focus).toBeNull();
  });
});
