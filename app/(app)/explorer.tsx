import React, { useState, useEffect, useCallback } from 'react';
import { View, ScrollView, Pressable, ActivityIndicator, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, UserCircle, Mountains, Buildings, Car, Waves, Sparkle, CaretRight, Globe } from 'phosphor-react-native';
import { explorerService, ExplorerDestination } from '../../services/explorerService';
import { Screen, Txt, Button, IconButton, useTheme } from '../../components/ui';
import { FilterChip } from '../../components/explorer/FilterChip';
import { SearchBar } from '../../components/explorer/SearchBar';
import { DestinationCard } from '../../components/explorer/DestinationCard';
import { PhotoBackdrop } from '../../components/explorer/PhotoBackdrop';

const categories = ['Tout', 'Nature', 'Culture', 'Plage', 'Aventure', 'Gastronomie'];

const themes = [
  { id: '1', title: 'Montagne', Icon: Mountains, query: 'montagne' },
  { id: '2', title: 'Urbain', Icon: Buildings, query: 'ville urbain' },
  { id: '3', title: 'Roadtrip', Icon: Car, query: 'roadtrip route' },
  { id: '4', title: 'Détente', Icon: Waves, query: 'plage détente' },
];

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
      {/* En-tête */}
      <View className="px-4 pt-4 pb-4 flex-row justify-between items-center">
        <Txt variant="h1">Explorer</Txt>
        <View className="flex-row items-center" style={{ gap: 8 }}>
          <IconButton accessibilityLabel="Notifications" onPress={() => router.push('/notifications')}>
            <Bell size={20} color={c.text} />
          </IconButton>
          <IconButton accessibilityLabel="Mon profil" onPress={() => router.push('/profil')}>
            <UserCircle size={22} color={c.text} />
          </IconButton>
        </View>
      </View>

      {/* Recherche */}
      <View className="px-4 pb-4">
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmit={handleGenerateAndNavigate}
          onClear={clearSearch}
          busy={isSearching || isGenerating}
        />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={loadDestinations} tintColor={accent} />}
      >
        {/* Catégories */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingBottom: 20 }}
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
            <View className="px-4">
              <Txt variant="section" tone="muted" className="mb-3">
                {activeCategory === 'Tout' ? 'Tendances actuelles' : activeCategory}
              </Txt>

              {first ? (
                <DestinationCard item={first} variant="hero" onPress={() => router.push(`/destination/${first.id}`)} />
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
                    <DestinationCard key={item.id} item={item} onPress={() => router.push(`/destination/${item.id}`)} />
                  ))}
                  {pair.length === 1 ? <View style={{ flex: 1 }} /> : null}
                </View>
              ))}
            </View>

            {/* Thèmes */}
            <View className="px-4 mt-8">
              <Txt variant="section" tone="muted" className="mb-3">
                Idées par thème
              </Txt>
              <View className="flex-row flex-wrap" style={{ gap: 12 }}>
                {themes.map(({ id, title, Icon, query }) => (
                  <Pressable
                    key={id}
                    accessibilityRole="button"
                    accessibilityLabel={`Idées ${title}`}
                    onPress={() => setSearchQuery(query)}
                    className="bg-v-surface border border-v-border rounded-[20px] min-h-[96px] items-center justify-center active:opacity-80"
                    style={{ width: '48%', flexGrow: 1 }}
                  >
                    <View className="w-[40px] h-[40px] rounded-full bg-v-accent-tint items-center justify-center mb-2">
                      <Icon size={22} color={accentText} />
                    </View>
                    <Txt variant="rowTitle">{title}</Txt>
                  </Pressable>
                ))}
              </View>
            </View>
          </>
        ) : (
          <View className="px-4">
            <Txt variant="section" tone="muted" className="mb-4" numberOfLines={2}>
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
                    <PhotoBackdrop uri={item.imageUrl} scrim="none" style={{ width: 72, height: 72, borderRadius: 14 }} />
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
                  {isGenerating ? <ActivityIndicator size="small" color={accent} /> : <Sparkle size={18} color={accentText} weight="fill" />}
                  <Txt variant="label" tone="accent" className="ml-2 flex-shrink" numberOfLines={2}>
                    {isGenerating ? 'KIKO génère la fiche…' : `Générer « ${searchQuery} » avec KIKO`}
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
