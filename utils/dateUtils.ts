/**
 * Parse une date au format JJ/MM/AAAA en format YYYY-MM-DD pour Supabase
 */
export const parseDob = (input: string): string | null => {
  const parts = input.replace(/[^0-9]/g, '');
  if (parts.length !== 8) return null;
  const dd = parts.slice(0, 2);
  const mm = parts.slice(2, 4);
  const yyyy = parts.slice(4, 8);
  
  // Vérification de validité basique
  const d = new Date(`${yyyy}-${mm}-${dd}`);
  return isNaN(d.getTime()) ? null : `${yyyy}-${mm}-${dd}`;
};
