import { useRouter } from 'expo-router';
import { Sparkle, CaretRight, Globe } from 'phosphor-react-native';
import React, { useState, useEffect, useCallback } from 'react';
import { View, ScrollView, Pressable, ActivityIndicator, RefreshControl } from 'react-native';

import { DestinationCard } from '../../components/explorer/DestinationCard';
import { FilterChip } from '../../components/explorer/FilterChip';
import { PhotoBackdrop } from '../../components/explorer/PhotoBackdrop';
import { SearchBar } from '../../components/explorer/SearchBar';
import { Screen, Txt, Button, useTheme } from '../../components/ui';
import { explorerService, ExplorerDestination } from '../../services/explorerService';

const categories = ['Tout', 'Culture', 'Nature', 'Plage', 'Gastronomie'];

// Mois courant (« Juin ») : période du badge de recherche et du libellé de section.
const currentMonth = new Date().toLocaleDateString('fr-FR', { month: 'long' });
const monthLabel = currentMonth.charAt(0).toUpperCase() + currentMonth.slice(1);

export default function ExplorerScreen() {
  const router = useRouter();
  const { c, accent, accentText } = useTheme();
  const [activeCategory, setActiveCategory] = useState('Tout');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ExplorerDestination[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [destinations, setDestinations] = useState<ExplorerDestination[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    loadDestinations();
  }, [activeCategory]);

  const loadDestinations = async () => {
    setIsRefreshing(true);
    const { data } = await explorerService.getAllDestinations(activeCategory);
    if (data) setDestinations(data);
    setIsRefreshing(false);
  };

  const handleSearch = useCallback(async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const { data } = await explorerService.searchDestinations(query);
      setSearchResults(data || []);
    } catch (err) {
      console.warn('[Explorer] Erreur recherche:', err);
    } finally {
      setIsSearching(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery.length > 2) {
        handleSearch(searchQuery);
      } else if (searchQuery === '') {
        setSearchResults([]);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery, handleSearch]);

  const handleSearchResultPress = async (item: ExplorerDestination) => {
    router.push(`/destination/${item.id}`);
  };

  const handleGenerateAndNavigate = async () => {
    if (!searchQuery.trim()) return;
    setIsGenerating(true);
    try {
      const { data } = await explorerService.getOrGenerateDestination(searchQuery.trim());
      if (data?.id) {
        router.push(`/destination/${data.id}`);
      }
    } catch (err) {
      console.warn('[Explorer] Erreur génération:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const clearSearch = () => {
    setSearchQuery('');
    setSearchResults([]);
  };

  // Première destination en grande carte, le reste en grille 2 colonnes.
  const [first, ...rest] = destinations;
  const pairs: ExplorerDestination[][] = [];
  for (let i = 0; i < rest.length; i += 2) pairs.push(rest.slice(i, i + 2));

  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: 16, paddingBottom: 32 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={loadDestinations}
            tintColor={accent}
          />
        }
      >
        {/* En-tête */}
        <View className="px-[22px]">
          <Txt variant="h1" accessibilityRole="header">
            Explorer
          </Txt>
        </View>

        {/* Recherche */}
        <View className="px-4 mt-[14px]">
          <SearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmit={handleGenerateAndNavigate}
            onClear={clearSearch}
            busy={isSearching || isGenerating}
            trailingBadge={monthLabel}
          />
        </View>

        {/* Catégories */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingTop: 14 }}
          className="grow-0"
        >
          {categories.map((cat) => (
            <FilterChip
              key={cat}
              label={cat}
              selected={activeCategory === cat}
              onPress={() => {
                setActiveCategory(cat);
                clearSearch();
              }}
            />
          ))}
        </ScrollView>

        {searchQuery === '' ? (
          <>
            <View>
              <Txt variant="section" tone="muted" className="px-[22px] pt-[22px] pb-[10px]">
                {activeCategory === 'Tout'
                  ? `Idéal en ${monthLabel.toLowerCase()}`
                  : activeCategory}
              </Txt>
              <View className="px-4">
                {first ? (
                  <DestinationCard
                    item={first}
                    variant="hero"
                    onPress={() => router.push(`/destination/${first.id}`)}
                  />
                ) : isRefreshing ? (
                  <View className="py-16">
                    <ActivityIndicator color={accent} />
                  </View>
                ) : (
                  <View className="items-center py-12">
                    <Globe size={40} color={c.textFaint} />
                    <Txt tone="muted" className="mt-3 text-center">
                      Aucune destination pour le moment
                    </Txt>
                  </View>
                )}

                {pairs.map((pair) => (
                  <View key={pair[0].id} className="flex-row mt-3" style={{ gap: 12 }}>
                    {pair.map((item) => (
                      <DestinationCard
                        key={item.id}
                        item={item}
                        onPress={() => router.push(`/destination/${item.id}`)}
                      />
                    ))}
                    {pair.length === 1 ? <View style={{ flex: 1 }} /> : null}
                  </View>
                ))}
              </View>
            </View>
          </>
        ) : (
          <View className="px-4">
            <Txt variant="section" tone="muted" className="mt-[22px] mb-4" numberOfLines={2}>
              {`Résultats pour « ${searchQuery} »`}
            </Txt>

            {searchResults.length > 0 ? (
              <>
                {searchResults.map((item) => (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.name}${item.country ? `, ${item.country}` : ''}`}
                    className="flex-row items-center mb-3 bg-v-surface rounded-[20px] border border-v-border p-3 active:opacity-80"
                    onPress={() => handleSearchResultPress(item)}
                  >
                    <PhotoBackdrop
                      uri={item.imageUrl}
                      scrim="none"
                      style={{ width: 72, height: 72, borderRadius: 14 }}
                    />
                    <View className="flex-1 ml-3">
                      <Txt variant="rowTitle" numberOfLines={1}>
                        {item.name}
                      </Txt>
                      {item.country ? (
                        <Txt variant="meta" tone="muted" numberOfLines={1}>
                          {item.country}
                        </Txt>
                      ) : null}
                      <View className="flex-row items-center mt-1.5">
                        <View className="bg-v-accent-tint rounded-full px-2.5 h-[22px] justify-center">
                          <Txt variant="badge" tone="accent">
                            {item.category}
                          </Txt>
                        </View>
                        <Txt variant="meta" tone="muted" className="ml-2">
                          {item.budgetLevel}
                        </Txt>
                      </View>
                    </View>
                    <CaretRight size={18} color={c.textFaint} />
                  </Pressable>
                ))}

                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: isGenerating, busy: isGenerating }}
                  disabled={isGenerating}
                  className="flex-row items-center justify-center mt-1 min-h-[56px] rounded-[20px] bg-v-accent-tint border border-v-accent px-4 active:opacity-80"
                  onPress={handleGenerateAndNavigate}
                >
                  {isGenerating ? (
                    <ActivityIndicator size="small" color={accent} />
                  ) : (
                    <Sparkle size={18} color={accentText} weight="fill" />
                  )}
                  <Txt variant="label" tone="accent" className="ml-2 flex-shrink" numberOfLines={2}>
                    {isGenerating
                      ? 'KIKO génère la fiche…'
                      : `Générer « ${searchQuery} » avec KIKO`}
                  </Txt>
                </Pressable>
              </>
            ) : !isSearching ? (
              <View className="py-6 items-center">
                <Globe size={48} color={c.textFaint} />
                <Txt tone="muted" className="mt-4 mb-6 text-center">
                  Aucune destination trouvée dans notre base
                </Txt>
                <Button
                  label={isGenerating ? 'KIKO génère la fiche…' : 'Découvrir avec KIKO'}
                  loading={isGenerating}
                  onPress={handleGenerateAndNavigate}
                  accessibilityLabel={`Découvrir ${searchQuery} avec KIKO`}
                  className="self-stretch"
                />
              </View>
            ) : (
              <View className="py-20">
                <ActivityIndicator size="large" color={accent} />
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}
