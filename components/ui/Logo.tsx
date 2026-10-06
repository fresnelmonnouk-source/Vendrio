import { Text } from 'react-native';
import { Svg, Path, Rect, Circle } from 'react-native-svg';

type LogoSpace = 'voyageur' | 'pro' | 'agence';

const SPACE_COLOR: Record<LogoSpace, string> = {
  voyageur: '#5ED3C0',
  pro: '#FFB067',
  agence: '#A99BFF',
};

const INK = '#0E0F12';
const IVORY = '#F3EFE7';
const ROUTE = 'M17 46c0-12 10-14 15-14s15-2 15-14';

/**
 * Logo Vendrio : itinéraire (départ -> trajet -> destination).
 * - size < 40 : version simplifiée (trait 7, destination r8, sans point de départ ni œil).
 * - taille minimale 24.
 * - inverted : carré nuit, trait/destination à la couleur d'espace (pour fonds ivoire).
 */
export function Logo({
  size = 64,
  space = 'voyageur',
  inverted = false,
}: {
  size?: number;
  space?: 'voyageur' | 'pro' | 'agence';
  inverted?: boolean;
}) {
  const s = Math.max(24, size);
  const small = s < 40;
  const accent = SPACE_COLOR[space];

  const bg = inverted ? INK : accent;
  const stroke = inverted ? accent : INK;
  const startFill = inverted ? IVORY : INK;
  const endFill = inverted ? accent : INK;
  const eye = inverted ? INK : accent;

  return (
    <Svg width={s} height={s} viewBox="0 0 64 64">
      <Rect width={64} height={64} rx={18} fill={bg} />
      <Path
        d={ROUTE}
        fill="none"
        stroke={stroke}
        strokeWidth={small ? 7 : 6}
        strokeLinecap="round"
      />
      {!small && <Circle cx={17} cy={46} r={4} fill={startFill} />}
      <Circle cx={47} cy={18} r={small ? 8 : 7.5} fill={endFill} />
      {!small && <Circle cx={47} cy={18} r={2.8} fill={eye} />}
    </Svg>
  );
}

/** Logotype « Vendrio » : Manrope 800, tracking -0.03em (défaut 32 = splash). */
export function Wordmark({
  size = 32,
  color = IVORY,
}: {
  space?: LogoSpace;
  size?: number;
  color?: string;
}) {
  return (
    <Text
      style={{
        fontFamily: 'Manrope_800ExtraBold',
        fontSize: size,
        lineHeight: Math.round(size * 1.06),
        letterSpacing: -0.03 * size,
        color,
      }}
    >
      Vendrio
    </Text>
  );
}
