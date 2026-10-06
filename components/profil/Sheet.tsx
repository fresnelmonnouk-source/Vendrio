import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView } from 'react-native';

import { ThemedModalRoot } from '../copilot/ThemedModalRoot';
import { Txt, useTheme } from '../ui';

interface Props {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

// Feuille modale r28 (même patron que la traduction vocale) : voile `scrim`, fond `bg`, titre `pageTitle`.
export function Sheet({ visible, title, onClose, children }: Props) {
  const { c } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <ThemedModalRoot>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className="flex-1"
        >
          <Pressable
            accessibilityLabel="Fermer"
            className="flex-1 justify-end"
            style={{ backgroundColor: c.scrim }}
            onPress={onClose}
          >
            <Pressable
              onPress={() => {}}
              className="bg-v-bg border-t border-v-border px-5 pt-6 pb-10 w-full"
              style={{ borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: '85%' }}
            >
              <Txt variant="pageTitle" className="mb-3" accessibilityRole="header">
                {title}
              </Txt>
              <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                {children}
              </ScrollView>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </ThemedModalRoot>
    </Modal>
  );
}
