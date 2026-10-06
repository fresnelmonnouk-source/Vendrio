import DateTimePicker from '@react-native-community/datetimepicker';
import { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, View } from 'react-native';

import { Txt, useTheme } from '../ui';

interface Props {
  visible: boolean;
  value: Date;
  onConfirm: (date: Date) => void;
  onClose: () => void;
  minimumDate?: Date;
  maximumDate?: Date;
}

// Sélecteur de date : natif sur Android, feuille basse thémée sur iOS.
export function DatePickerSheet({
  visible,
  value,
  onConfirm,
  onClose,
  minimumDate,
  maximumDate,
}: Props) {
  const { c, theme } = useTheme();
  const [draft, setDraft] = useState(value);
  useEffect(() => {
    if (visible) setDraft(value);
  }, [visible, value]);

  if (!visible) return null;

  if (Platform.OS === 'android') {
    return (
      <DateTimePicker
        value={value}
        mode="date"
        display="default"
        minimumDate={minimumDate}
        maximumDate={maximumDate}
        onChange={(_, date) => {
          if (date) onConfirm(date);
          else onClose();
        }}
      />
    );
  }

  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end" style={{ backgroundColor: c.scrim }}>
        <View className="bg-v-surface rounded-t-[24px] p-5">
          <View className="flex-row justify-between mb-3">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Annuler"
              hitSlop={12}
              onPress={onClose}
            >
              <Txt variant="button" tone="accent">
                Annuler
              </Txt>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Valider la date"
              hitSlop={12}
              onPress={() => onConfirm(draft)}
            >
              <Txt variant="button" tone="accent">
                OK
              </Txt>
            </Pressable>
          </View>
          <DateTimePicker
            value={draft}
            mode="date"
            display="spinner"
            minimumDate={minimumDate}
            maximumDate={maximumDate}
            themeVariant={theme}
            onChange={(_, date) => {
              if (date) setDraft(date);
            }}
            style={{ height: 200 }}
          />
        </View>
      </View>
    </Modal>
  );
}
