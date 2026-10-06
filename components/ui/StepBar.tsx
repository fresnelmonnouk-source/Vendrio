import { View } from 'react-native';
import { Txt } from './Txt';

interface Props {
  step: number;
  total: number;
}

// Barre de progression segmentée « 1/3 » (inscription).
export function StepBar({ step, total }: Props) {
  return (
    <View className="flex-1 flex-row items-center ml-4">
      <View className="flex-1 flex-row" style={{ gap: 6 }}>
        {Array.from({ length: total }, (_, i) => (
          <View key={i} className={`flex-1 h-[4px] rounded-full ${i < step ? 'bg-v-accent' : 'bg-v-outline'}`} />
        ))}
      </View>
      <Txt variant="meta" tone="faint" className="ml-3">
        {step}/{total}
      </Txt>
    </View>
  );
}
