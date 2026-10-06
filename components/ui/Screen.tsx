import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useTheme } from './useTheme';

interface Props {
  children: ReactNode;
  /** Active le décalage clavier (écrans avec champs). */
  keyboard?: boolean;
  className?: string;
}

// Fond + zone sûre + barre d'état adaptés au thème « Nuit · Lagon ».
export function Screen({ children, keyboard = false, className }: Props) {
  const { theme } = useTheme();
  const body = keyboard ? (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
      {children}
    </KeyboardAvoidingView>
  ) : (
    <View className="flex-1">{children}</View>
  );
  return (
    <SafeAreaView className={`flex-1 bg-v-bg ${className ?? ''}`}>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      {body}
    </SafeAreaView>
  );
}
