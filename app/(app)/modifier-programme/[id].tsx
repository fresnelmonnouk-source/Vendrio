import React, { useState, useEffect } from 'react';
import { View, ScrollView, Pressable, ActivityIndicator, Switch } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { X, CaretDown, CaretUp, Plus } from 'phosphor-react-native';
import { claudeService } from '../../../services/claude';
import { Programme, ProgrammeDay } from '../../../types/programme';
import { Screen, Txt, Button, IconButton, useTheme } from '../../../components/ui';
import { KikoNote } from '../../../components/planning/KikoNote';

export default function ModifierProgrammeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { c, accent, onAccent } = useTheme();

  const [programme, setProgramme] = useState<Programme | null>(null);
  const [days, setDays] = useState<ProgrammeDay[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedDay, setExpandedDay] = useState<number | null>(1);
  const [disabledActivities, setDisabledActivities] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const fetchProgramme = async () => {
      try {
        const result = await claudeService.generateProgramme({ destination: 'Japon' });
        if (result.data && result.days) {
          setProgramme(result.data);
          setDays(result.days);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchProgramme();
  }, [id]);

  const toggleActivity = (dayId: string, activityIndex: number) => {
    const key = `${dayId}-${activityIndex}`;
    setDisabledActivities((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleAddDay = () => {
    const nextDayNumber = days.length + 1;
    const newDay: ProgrammeDay = {
      id: `day-${nextDayNumber}-${Date.now()}`,
      programmeId: id || 'current-trip',
      dayNumber: nextDayNumber,
      city: days.length > 0 ? days[days.length - 1].city : 'Nouvelle destination',
      title: 'Journée personnalisée',
      date: new Date().toISOString(),
      activities: [
        {
          title: 'Activité libre',
          timeEstimate: 'Journée entière',
          description: 'Profitez de cette journée pour explorer à votre guise.',
          location: 'Centre ville',
          bookingRequired: false,
        },
      ],
      restaurants: [],
      dailyBudgetApprox: 0,
      iaNotes: 'Journée ajoutée manuellement par l\'utilisateur.',
      accommodation: days.length > 0 ? days[days.length - 1].accommodation : undefined,
    };
    setDays([...days, newDay]);
    setExpandedDay(nextDayNumber);
  };

  if (isLoading) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center px-6">
          <ActivityIndicator size="large" color={accent} />
          <Txt variant="bodyLg" tone="muted" className="mt-4" accessibilityLiveRegion="polite">
            Chargement du mode édition...
          </Txt>
        </View>
      </Screen>
    );
  }

  if (!programme) return null;

  return (
    <Screen>
      {/* En-tête : fermer + titre (maquette 29) */}
      <View className="px-4 pt-3 pb-3 flex-row items-center">
        <IconButton accessibilityLabel="Fermer sans enregistrer" onPress={() => router.back()}>
          <X size={20} color={c.text} weight="regular" />
        </IconButton>
        <View className="flex-1 ml-3">
          <Txt variant="pageTitle" numberOfLines={1}>
            Modifier le programme
          </Txt>
          <Txt variant="bodySm" tone="muted">
            Japon · {days.length} jours
          </Txt>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        {days.map((day) => {
          const isExpanded = expandedDay === day.dayNumber;
          const Caret = isExpanded ? CaretUp : CaretDown;

          return (
            <View
              key={day.id}
              className={`mb-3 rounded-[20px] bg-v-surface overflow-hidden ${
                isExpanded ? 'border-2 border-v-accent' : 'border border-v-border'
              }`}
            >
              {/* En-tête du jour */}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Jour ${day.dayNumber}, ${day.city}`}
                accessibilityState={{ expanded: isExpanded }}
                onPress={() => setExpandedDay(isExpanded ? null : day.dayNumber)}
                className="min-h-[64px] px-4 py-3 flex-row items-center active:opacity-80"
              >
                <View
                  className={`w-[32px] h-[32px] rounded-full items-center justify-center mr-3 ${isExpanded ? 'bg-v-accent' : 'bg-v-outline'}`}
                >
                  <Txt variant="chip" tone={isExpanded ? 'onaccent' : 'text'}>
                    {day.dayNumber}
                  </Txt>
                </View>
                <View className="flex-1">
                  <Txt variant="rowTitle" numberOfLines={1}>
                    Jour {day.dayNumber} · {day.city}
                  </Txt>
                  {!isExpanded && (
                    <Txt variant="meta" tone="muted" numberOfLines={1}>
                      {day.title}
                    </Txt>
                  )}
                </View>
                <Caret size={18} color={c.textMuted} weight="regular" />
              </Pressable>

              {/* Contenu déplié */}
              {isExpanded && (
                <View className="px-4 pb-4 pt-3 border-t border-v-border">
                  {/* Hébergement */}
                  {day.accommodation && (
                    <View className="mb-5">
                      <Txt variant="section" tone="muted" className="mb-3">
                        Hébergement
                      </Txt>
                      <KikoNote label="IA recommande">
                        <View>
                          <Txt variant="rowTitle">{day.accommodation.name}</Txt>
                          {!!day.accommodation.description && (
                            <Txt variant="bodySm" tone="strong" className="mt-1">
                              {day.accommodation.description}
                            </Txt>
                          )}
                        </View>
                      </KikoNote>

                      {/* Alternatives horizontales */}
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        className="mt-3 -mx-4"
                        contentContainerStyle={{ paddingHorizontal: 16 }}
                      >
                        {[
                          { name: 'Hotel Zen Tokyo', price: '120€ / nuit' },
                          { name: 'Ryokan Asakusa', price: '150€ / nuit' },
                          { name: 'APA Hotel', price: '90€ / nuit' },
                        ].map((alt) => (
                          <View
                            key={alt.name}
                            className="w-[176px] rounded-[16px] border border-v-border bg-v-bg p-3 mr-3"
                          >
                            <Txt variant="rowTitle" numberOfLines={1}>
                              {alt.name}
                            </Txt>
                            <Txt variant="label" tone="accent" className="mt-1">
                              {alt.price}
                            </Txt>
                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel={`Choisir ${alt.name}`}
                              className="mt-2 h-[44px] items-center justify-center rounded-full border border-v-outline active:opacity-70"
                            >
                              <Txt variant="chip">Choisir</Txt>
                            </Pressable>
                          </View>
                        ))}
                      </ScrollView>
                    </View>
                  )}

                  {/* Activités */}
                  <View>
                    <Txt variant="section" tone="muted" className="mb-3">
                      Activités
                    </Txt>
                    {day.activities.map((act, i) => {
                      const isDisabled = disabledActivities[`${day.id}-${i}`];
                      return (
                        <View key={i} className={`mb-3 ${isDisabled ? 'opacity-70' : ''}`}>
                          <View className="min-h-[64px] flex-row items-center justify-between rounded-[16px] border border-v-border bg-v-bg px-4 py-3">
                            <View className="flex-1 pr-3">
                              <Txt
                                variant="rowTitle"
                                tone={isDisabled ? 'muted' : 'text'}
                                style={isDisabled ? { textDecorationLine: 'line-through' } : undefined}
                              >
                                {act.title}
                              </Txt>
                              <Txt variant="meta" tone="muted" className="mt-0.5">
                                {act.timeEstimate}
                              </Txt>
                            </View>
                            <Switch
                              accessibilityLabel={`${isDisabled ? 'Réactiver' : 'Désactiver'} ${act.title}`}
                              value={!isDisabled}
                              onValueChange={() => toggleActivity(day.id, i)}
                              trackColor={{ false: c.outline, true: accent }}
                              thumbColor={onAccent}
                            />
                          </View>

                          {/* Alternatives si désactivé */}
                          {isDisabled && (
                            <View className="mt-2 ml-1">
                              <Txt variant="meta" tone="muted" className="mb-2">
                                Alternatives suggérées :
                              </Txt>
                              <View className="flex-row flex-wrap">
                                {['+ Musée National', '+ Marché local'].map((alt) => (
                                  <Pressable
                                    key={alt}
                                    accessibilityRole="button"
                                    accessibilityLabel={`Ajouter ${alt.replace('+ ', '')}`}
                                    className="mr-2 mb-2 min-h-[44px] justify-center rounded-full border border-v-accent bg-v-accent-tint px-4 active:opacity-70"
                                  >
                                    <Txt variant="chip" tone="accent">
                                      {alt}
                                    </Txt>
                                  </Pressable>
                                ))}
                              </View>
                            </View>
                          )}
                        </View>
                      );
                    })}
                  </View>
                </View>
              )}
            </View>
          );
        })}

        {/* Ajout journée */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ajouter une journée"
          className="mt-1 mb-4 min-h-[56px] flex-row items-center justify-center rounded-[20px] border border-dashed border-v-outline px-4 active:opacity-70"
          onPress={handleAddDay}
        >
          <Plus size={20} color={accent} weight="regular" />
          <Txt variant="rowTitle" tone="accent" className="ml-2">
            Ajouter une journée
          </Txt>
        </Pressable>
      </ScrollView>

      {/* Bouton persistant */}
      <View className="absolute bottom-0 left-0 right-0 bg-v-bg px-4 pt-3 pb-5">
        <Button
          label="Sauvegarder les modifications"
          onPress={() => router.push(`/programme/${id}`)}
        />
      </View>
    </Screen>
  );
}
