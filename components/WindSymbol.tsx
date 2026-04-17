import React from 'react';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';

interface WindSymbolProps {
  size?: number;
  color?: string;
  useGradient?: boolean;
}

export default function WindSymbol({ size = 80, color = '#FF6B35', useGradient = true }: WindSymbolProps) {
  const scale = size / 160;

  return (
    <Svg width={size} height={size} viewBox="0 0 160 160">
      <Defs>
        <LinearGradient id="windGradSymbol" x1="0%" y1="20%" x2="100%" y2="80%">
          <Stop offset="0%" stopColor="#FF6B35" />
          <Stop offset="100%" stopColor="#FF8C5A" />
        </LinearGradient>
      </Defs>
      {/* Arc 1: large outer sweep — full opacity */}
      <Path
        d="M 32 38 C 68 20, 128 26, 142 62 C 154 92, 128 112, 94 108"
        fill="none"
        stroke={useGradient ? 'url(#windGradSymbol)' : color}
        strokeWidth={11}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={1}
      />
      {/* Arc 2: mid curve — 72% opacity */}
      <Path
        d="M 26 76 C 52 60, 106 64, 114 90 C 120 110, 98 124, 70 120"
        fill="none"
        stroke={useGradient ? 'url(#windGradSymbol)' : color}
        strokeWidth={8.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.72}
      />
      {/* Arc 3: inner tight curl — 42% opacity */}
      <Path
        d="M 22 112 C 40 102, 78 106, 82 122 C 86 136, 68 144, 54 140"
        fill="none"
        stroke={useGradient ? 'url(#windGradSymbol)' : color}
        strokeWidth={6}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.42}
      />
    </Svg>
  );
}
