import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Button, Input } from '../ui';
import { Sheet } from './Sheet';

interface Props {
  visible: boolean;
  title: string;
  label: string;
  value: string;
  onSave: (val: string) => void;
  onClose: () => void;
  loading?: boolean;
  errorMsg?: string | null;
}

// Feuille d'édition d'une valeur texte (prénom, nom de l'assistant) avec le champ du kit.
export function EditSheet({
  visible,
  title,
  label,
  value,
  onSave,
  onClose,
  loading = false,
  errorMsg = null,
}: Props) {
  const [text, setText] = useState(value);
  useEffect(() => {
    if (visible) setText(value);
  }, [visible, value]);

  return (
    <Sheet visible={visible} title={title} onClose={onClose}>
      <Input
        label={label}
        value={text}
        onChangeText={setText}
        autoFocus
        error={errorMsg ?? undefined}
      />
      <View className="mt-2" style={{ gap: 8 }}>
        <Button
          label="Enregistrer"
          loading={loading}
          disabled={!text.trim()}
          onPress={() => onSave(text)}
        />
        <Button label="Annuler" variant="ghost" onPress={onClose} />
      </View>
    </Sheet>
  );
}
