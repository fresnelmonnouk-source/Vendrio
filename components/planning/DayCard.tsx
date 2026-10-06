import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Sparkle } from 'phosphor-react-native';
import { Txt, useTheme } from '../ui';
import type { ProgrammeDay } from '../../types/programme';

interface Props {
  day: ProgrammeDay;
  /** Ouverte au premier rendu (maquette programme : seul le jour 1 est déplié). */
  defaultExpanded?: boolean;
  /** Carte repliée atténuée (opacité .7 sur les jours lointains). */
  faded?: boolean;
  /** Appelé à l'ouverture de la carte (permet à l'écran de savoir quel jour modifier). */
  onOpen?: (dayNumber: number) => void;
}

// « Lun 15 juin » (jour abrégé capitalisé, sans point)
export function formatDayDate(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const s = d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'long' }).replace('.', '');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// Carte d'un jour d'itinéraire (maquette programme) : « Jour N · Ville » + date, activités horodatées, conseil KIKO.
export function DayCard({ day, defaultExpanded = false, faded = false, onOpen }: Props) {
  const { accent, accentText } = useTheme();
  const [open, setOpen] = useState(defaultExpanded);
  const date = formatDayDate(day.date);
  return (
    <View
      className={`mt-[10px] rounded-[22px] bg-v-surface overflow-hidden ${open ? 'border border-v-border' : ''}`}
      style={!open && faded ? { opacity: 0.7 } : undefined}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Jour ${day.dayNumber}, ${day.city}${date ? `, ${date}` : ''}`}
        accessibilityState={{ expanded: open }}
        onPress={() => {
          const next = !open;
          setOpen(next);
          if (next) onOpen?.(day.dayNumber);
        }}
        className="min-h-[56px] flex-row items-center justify-between active:opacity-80"
        style={{ paddingHorizontal: 18, paddingVertical: open ? 18 : 16, paddingBottom: open ? 0 : 16 }}
      >
        <Txt variant="rowTitle" className="flex-1 mr-3" numberOfLines={1} style={{ fontSize: 17, lineHeight: 22 }}>
          Jour {day.dayNumber} · {day.city}
        </Txt>
        {date ? (
          <Txt variant="label" tone="muted" style={{ fontFamily: 'Manrope_400Regular' }}>
            {date}
          </Txt>
        ) : null}
      </Pressable>

      {open ? (
        <View style={{ padding: 18, paddingTop: 14, gap: 14 }}>
          <View style={{ gap: 10 }}>
            {(day.activities ?? []).map((act, i) => {
              const time = (act.timeEstimate ?? '').split(' - ')[0];
              return (
                <View key={i} className="flex-row items-center" style={{ gap: 12 }}>
                  <Txt variant="bodySm" tone="muted" className="w-[56px]" style={{ fontVariant: ['tabular-nums'] }}>
                    {time}
                  </Txt>
                  <Txt variant="bodySm" className="flex-1">
                    {act.title}
                  </Txt>
                  {act.bookingRequired ? (
                    <View className="rounded-full bg-v-accent px-[9px] py-1">
                      <Txt variant="badge" tone="onaccent" style={{ fontFamily: 'Manrope_700Bold' }}>
                        Réservable
                      </Txt>
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
          {day.iaNotes ? (
            <View className="flex-row pt-3 border-t border-v-border" style={{ gap: 6 }}>
              <View style={{ paddingTop: 3 }}>
                <Sparkle size={13} color={accent} weight="fill" />
              </View>
              <Txt variant="label" tone="accent" className="flex-1" style={{ fontFamily: 'Manrope_400Regular', color: accentText, lineHeight: 19 }}>
                {day.iaNotes}
              </Txt>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
