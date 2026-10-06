import { Txt } from '../ui';

// Libellé de section (maquette) : 13/700, +0.12em, majuscules, gris moyen.
export function SectionLabel({ children, className }: { children: string; className?: string }) {
  return (
    <Txt variant="section" tone="muted" accessibilityRole="header" className={className}>
      {children}
    </Txt>
  );
}
