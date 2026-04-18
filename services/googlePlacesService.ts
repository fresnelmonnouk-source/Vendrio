const GOOGLE_PLACES_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_PLACES_API_KEY || '';

export interface PlaceSuggestion {
  description: string;
  place_id: string;
  main_text: string;
  secondary_text: string;
}

export const googlePlacesService = {
  /**
   * Récupère des suggestions de lieux (Places API NEW v1)
   * @param input - Texte saisi par l'utilisateur
   * @returns Liste de suggestions adaptées au format de l'app
   */
  getSuggestions: async (input: string): Promise<PlaceSuggestion[]> => {
    if (!input || input.length < 3 || !GOOGLE_PLACES_API_KEY) return [];

    try {
      const response = await fetch(
        'https://places.googleapis.com/v1/places:autocomplete',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': GOOGLE_PLACES_API_KEY,
          },
          body: JSON.stringify({
            input,
            includedPrimaryTypes: ['(cities)'],
            languageCode: 'fr',
          }),
        }
      );

      if (!response.ok) throw new Error(`Google Places API Error: ${response.status}`);

      const data = await response.json();
      
      // Adaptation du format New API vers le format attendu par creer.tsx
      return (data.suggestions || []).map((s: any) => ({
        description: s.placePrediction.text.text,
        place_id: s.placePrediction.placeId,
        main_text: s.placePrediction.structuredFormat.mainText.text,
        secondary_text: s.placePrediction.structuredFormat.secondaryText?.text || '',
      }));
    } catch (error) {
      console.error('[Google Places] Erreur suggestions (New API) :', error);
      return [];
    }
  },

  /**
   * Recherche des destinations avec photo pour l'écran Explorer
   */
  searchDestinations: async (query: string): Promise<{ id: string; name: string; photoUrl: string }[]> => {
    if (!query || !GOOGLE_PLACES_API_KEY) return [];

    try {
      const response = await fetch('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': GOOGLE_PLACES_API_KEY,
          'X-Goog-FieldMask': 'places.id,places.displayName,places.photos',
        },
        body: JSON.stringify({
          textQuery: `${query} destination voyage`,
          languageCode: 'fr',
          maxResultCount: 10,
          rankPreference: 'RELEVANCE',
          strictTypeFiltering: false,
        }),
      });

      if (!response.ok) throw new Error(`Places Text Search Error: ${response.status}`);

      const data = await response.json();
      return (data.places || [])
        .map((p: any) => {
          const photo = p.photos?.[0];
          return {
            id: p.id,
            name: p.displayName?.text || query,
            photoUrl: photo
              ? `https://places.googleapis.com/v1/${photo.name}/media?maxWidthPx=800&key=${GOOGLE_PLACES_API_KEY}`
              : '',
          };
        })
        .filter((p: any) => p.photoUrl);
    } catch (error) {
      console.warn('[Google Places] Erreur recherche destinations :', error);
      return [];
    }
  },

  /**
   * Récupère les détails d'un lieu (Places API NEW v1)
   * Utilise FieldMask pour ne payer que ce qu'on consomme
   */
  getPlaceDetails: async (placeId: string) => {
    if (!GOOGLE_PLACES_API_KEY) return null;

    try {
      const response = await fetch(
        `https://places.googleapis.com/v1/places/${placeId}`,
        {
          headers: {
            'X-Goog-Api-Key': GOOGLE_PLACES_API_KEY,
            'X-Goog-FieldMask': 'id,name,formattedAddress,location,viewport,photos',
          },
        }
      );

      if (!response.ok) throw new Error(`Google Places Details Error: ${response.status}`);

      const data = await response.json();
      return {
        ...data,
        geometry: { location: data.location }, // Compatibilité avec l'ancien format si besoin
      };
    } catch (error) {
      console.error('[Google Places] Erreur détails (New API) :', error);
      return null;
    }
  },
};
