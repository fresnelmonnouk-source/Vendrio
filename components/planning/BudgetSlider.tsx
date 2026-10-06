import { useRef, useState } from 'react';
import { PanResponder, View, type LayoutChangeEvent } from 'react-native';
import { Txt } from '../ui';

interface Props {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}

const THUMB = 20;

function formatEuro(n: number): string {
  return `${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} €`;
}

// Carte « Budget » avec curseur (maquette brief) : piste 6 px r3, remplissage accent, poignée ivoire 20 px.
export function BudgetSlider({ value, min, max, step, onChange }: Props) {
  const [width, setWidth] = useState(0);
  const widthRef = useRef(0);
  const startRatio = useRef(0);
  const cfg = useRef({ min, max, step, onChange, value });
  cfg.current = { min, max, step, onChange, value };

  const ratio = Math.min(1, Math.max(0, (value - min) / (max - min)));

  const setFromRatio = (r: number) => {
    const { min: mn, max: mx, step: st, onChange: cb } = cfg.current;
    const raw = mn + Math.min(1, Math.max(0, r)) * (mx - mn);
    cb(Math.min(mx, Math.max(mn, Math.round(raw / st) * st)));
  };

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const w = widthRef.current || 1;
        startRatio.current = e.nativeEvent.locationX / w;
        setFromRatio(startRatio.current);
      },
      onPanResponderMove: (_e, g) => {
        const w = widthRef.current || 1;
        setFromRatio(startRatio.current + g.dx / w);
      },
    }),
  ).current;

  const onLayout = (e: LayoutChangeEvent) => {
    widthRef.current = e.nativeEvent.layout.width;
    setWidth(e.nativeEvent.layout.width);
  };

  return (
    <View className="rounded-[20px] border border-v-border bg-v-surface p-4" style={{ gap: 12 }}>
      <View className="flex-row justify-between items-center">
        <Txt variant="bodySm" tone="muted">
          Budget
        </Txt>
        <Txt variant="bodySm" tone="accent" style={{ fontFamily: 'Manrope_800ExtraBold' }} accessibilityLiveRegion="polite">
          {formatEuro(value)}
        </Txt>
      </View>
      <View
        {...pan.panHandlers}
        onLayout={onLayout}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Budget par personne, hors vols"
        accessibilityValue={{ min, max, now: value, text: formatEuro(value) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => {
          const delta = e.nativeEvent.actionName === 'increment' ? step : -step;
          cfg.current.onChange(Math.min(max, Math.max(min, value + delta)));
        }}
        className="justify-center"
        style={{ height: 44 }}
      >
        <View pointerEvents="none" className="h-[6px] rounded-[3px] bg-v-outline">
          <View className="h-full rounded-[3px] bg-v-accent" style={{ width: `${ratio * 100}%` }} />
        </View>
        {width > 0 ? (
          <View
            pointerEvents="none"
            className="absolute rounded-full bg-v-inverse"
            style={{ width: THUMB, height: THUMB, left: ratio * width - THUMB / 2, top: (44 - THUMB) / 2 }}
          />
        ) : null}
      </View>
    </View>
  );
}
