import { Bell } from 'phosphor-react-native';
import { Image, Pressable, View } from 'react-native';

import { fontFamily } from '../../constants/theme';
import { Txt, useTheme } from '../ui';

interface Props {
  title: string;
  avatarUrl?: string | null;
  /** Initiales (2 lettres : prénom + nom). */
  initial?: string;
  onBell?: () => void;
  /** Pastille accent sur la cloche (notifications non lues). */
  hasUnread?: boolean;
  /** Absent = pas d'avatar (état « premier lancement » : titre seul). */
  onAvatar?: () => void;
  /** Titre 800 (état vide) au lieu de 700. */
  heavy?: boolean;
}

// En-tête d'accueil : salutation à gauche, cloche + avatar (40, contour fin) à droite.
export function HomeHeader({
  title,
  avatarUrl,
  initial,
  onBell,
  hasUnread,
  onAvatar,
  heavy,
}: Props) {
  const { c, accent, accentText } = useTheme();
  return (
    <View className="flex-row items-center justify-between">
      <Txt
        variant="greeting"
        className="flex-1 mr-3"
        style={heavy ? { fontFamily: fontFamily.extrabold } : undefined}
      >
        {title}
      </Txt>
      <View className="flex-row items-center" style={{ gap: 8 }}>
        {onBell ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hasUnread ? 'Notifications, non lues' : 'Notifications'}
            onPress={onBell}
            hitSlop={2}
            className="w-[40px] h-[40px] rounded-full items-center justify-center border active:opacity-70"
            style={{ borderColor: c.borderStrong }}
          >
            <Bell size={19} color={c.text} weight="regular" />
            {hasUnread ? (
              <View
                className="absolute rounded-full"
                style={{ top: 8, right: 9, width: 8, height: 8, backgroundColor: accent }}
              />
            ) : null}
          </Pressable>
        ) : null}
        {onAvatar ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Mon profil"
            onPress={onAvatar}
            hitSlop={2}
            className="w-[40px] h-[40px] rounded-full overflow-hidden items-center justify-center border active:opacity-70"
            style={{ borderColor: c.borderStrong }}
          >
            {avatarUrl ? (
              <Image
                source={{ uri: avatarUrl }}
                style={{ width: '100%', height: '100%', resizeMode: 'cover' }}
              />
            ) : (
              <Txt
                style={{
                  fontSize: 13,
                  lineHeight: 16,
                  fontFamily: fontFamily.bold,
                  color: accentText,
                }}
              >
                {initial}
              </Txt>
            )}
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
