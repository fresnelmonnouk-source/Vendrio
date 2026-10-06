import { Text, type TextProps } from 'react-native';
import { type as typeScale, type TypeVariant } from '../../constants/theme';

export type Tone = 'text' | 'strong' | 'muted' | 'faint' | 'accent' | 'onaccent' | 'danger';

const toneClass: Record<Tone, string> = {
  text: 'text-v-text',
  strong: 'text-v-strong',
  muted: 'text-v-muted',
  faint: 'text-v-faint',
  accent: 'text-v-accent-text',
  onaccent: 'text-v-onaccent',
  danger: 'text-v-danger',
};

interface Props extends TextProps {
  variant?: TypeVariant;
  tone?: Tone;
}

export function Txt({ variant = 'body', tone = 'text', className, style, ...rest }: Props) {
  return (
    <Text
      className={`${toneClass[tone]} ${className ?? ''}`}
      style={[typeScale[variant], style]}
      {...rest}
    />
  );
}
