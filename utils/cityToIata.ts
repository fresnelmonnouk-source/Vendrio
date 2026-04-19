export interface CityOption {
  city: string;
  iata: string;
  country: string;
}

export const CITY_IATA: CityOption[] = [
  // Europe
  { city: 'Paris', iata: 'CDG', country: 'France' },
  { city: 'Lyon', iata: 'LYS', country: 'France' },
  { city: 'Marseille', iata: 'MRS', country: 'France' },
  { city: 'Nice', iata: 'NCE', country: 'France' },
  { city: 'Bordeaux', iata: 'BOD', country: 'France' },
  { city: 'Toulouse', iata: 'TLS', country: 'France' },
  { city: 'Londres', iata: 'LHR', country: 'Royaume-Uni' },
  { city: 'Madrid', iata: 'MAD', country: 'Espagne' },
  { city: 'Barcelone', iata: 'BCN', country: 'Espagne' },
  { city: 'Rome', iata: 'FCO', country: 'Italie' },
  { city: 'Milan', iata: 'MXP', country: 'Italie' },
  { city: 'Amsterdam', iata: 'AMS', country: 'Pays-Bas' },
  { city: 'Lisbonne', iata: 'LIS', country: 'Portugal' },
  { city: 'Porto', iata: 'OPO', country: 'Portugal' },
  { city: 'Berlin', iata: 'BER', country: 'Allemagne' },
  { city: 'Francfort', iata: 'FRA', country: 'Allemagne' },
  { city: 'Vienne', iata: 'VIE', country: 'Autriche' },
  { city: 'Zurich', iata: 'ZRH', country: 'Suisse' },
  { city: 'Genève', iata: 'GVA', country: 'Suisse' },
  { city: 'Bruxelles', iata: 'BRU', country: 'Belgique' },
  { city: 'Prague', iata: 'PRG', country: 'Tchéquie' },
  { city: 'Budapest', iata: 'BUD', country: 'Hongrie' },
  { city: 'Athènes', iata: 'ATH', country: 'Grèce' },
  { city: 'Istanbul', iata: 'IST', country: 'Turquie' },
  { city: 'Reykjavik', iata: 'KEF', country: 'Islande' },
  { city: 'Copenhague', iata: 'CPH', country: 'Danemark' },
  { city: 'Stockholm', iata: 'ARN', country: 'Suède' },
  { city: 'Oslo', iata: 'OSL', country: 'Norvège' },
  { city: 'Helsinki', iata: 'HEL', country: 'Finlande' },
  { city: 'Varsovie', iata: 'WAW', country: 'Pologne' },
  // Amérique du Nord
  { city: 'New York', iata: 'JFK', country: 'États-Unis' },
  { city: 'Los Angeles', iata: 'LAX', country: 'États-Unis' },
  { city: 'Miami', iata: 'MIA', country: 'États-Unis' },
  { city: 'Chicago', iata: 'ORD', country: 'États-Unis' },
  { city: 'San Francisco', iata: 'SFO', country: 'États-Unis' },
  { city: 'Las Vegas', iata: 'LAS', country: 'États-Unis' },
  { city: 'Toronto', iata: 'YYZ', country: 'Canada' },
  { city: 'Montréal', iata: 'YUL', country: 'Canada' },
  { city: 'Vancouver', iata: 'YVR', country: 'Canada' },
  { city: 'Mexico', iata: 'MEX', country: 'Mexique' },
  { city: 'Cancún', iata: 'CUN', country: 'Mexique' },
  // Amérique du Sud
  { city: 'Lima', iata: 'LIM', country: 'Pérou' },
  { city: 'Buenos Aires', iata: 'EZE', country: 'Argentine' },
  { city: 'São Paulo', iata: 'GRU', country: 'Brésil' },
  { city: 'Rio de Janeiro', iata: 'GIG', country: 'Brésil' },
  { city: 'Bogotá', iata: 'BOG', country: 'Colombie' },
  // Asie
  { city: 'Tokyo', iata: 'TYO', country: 'Japon' },
  { city: 'Osaka', iata: 'KIX', country: 'Japon' },
  { city: 'Kyoto', iata: 'KIX', country: 'Japon' },
  { city: 'Séoul', iata: 'ICN', country: 'Corée du Sud' },
  { city: 'Pékin', iata: 'PEK', country: 'Chine' },
  { city: 'Shanghai', iata: 'PVG', country: 'Chine' },
  { city: 'Hong Kong', iata: 'HKG', country: 'Hong Kong' },
  { city: 'Singapour', iata: 'SIN', country: 'Singapour' },
  { city: 'Bangkok', iata: 'BKK', country: 'Thaïlande' },
  { city: 'Bali', iata: 'DPS', country: 'Indonésie' },
  { city: 'Jakarta', iata: 'CGK', country: 'Indonésie' },
  { city: 'Kuala Lumpur', iata: 'KUL', country: 'Malaisie' },
  { city: 'Hanoï', iata: 'HAN', country: 'Vietnam' },
  { city: 'Hô Chi Minh', iata: 'SGN', country: 'Vietnam' },
  { city: 'Dubaï', iata: 'DXB', country: 'Émirats arabes unis' },
  { city: 'Abu Dhabi', iata: 'AUH', country: 'Émirats arabes unis' },
  { city: 'Doha', iata: 'DOH', country: 'Qatar' },
  { city: 'Mumbai', iata: 'BOM', country: 'Inde' },
  { city: 'Delhi', iata: 'DEL', country: 'Inde' },
  { city: 'Maldives', iata: 'MLE', country: 'Maldives' },
  // Afrique
  { city: 'Casablanca', iata: 'CMN', country: 'Maroc' },
  { city: 'Marrakech', iata: 'RAK', country: 'Maroc' },
  { city: 'Le Caire', iata: 'CAI', country: 'Égypte' },
  { city: 'Nairobi', iata: 'NBO', country: 'Kenya' },
  { city: 'Johannesburg', iata: 'JNB', country: 'Afrique du Sud' },
  { city: 'Le Cap', iata: 'CPT', country: 'Afrique du Sud' },
  { city: 'Lomé', iata: 'LFW', country: 'Togo' },
  { city: 'Abidjan', iata: 'ABJ', country: "Côte d'Ivoire" },
  { city: 'Dakar', iata: 'DSS', country: 'Sénégal' },
  { city: 'Accra', iata: 'ACC', country: 'Ghana' },
  // Océanie
  { city: 'Sydney', iata: 'SYD', country: 'Australie' },
  { city: 'Melbourne', iata: 'MEL', country: 'Australie' },
  { city: 'Auckland', iata: 'AKL', country: 'Nouvelle-Zélande' },
];

export function searchCities(query: string): CityOption[] {
  if (!query || query.length < 2) return [];
  const q = query.toLowerCase().trim();
  return CITY_IATA.filter(
    c => c.city.toLowerCase().includes(q) || c.iata.toLowerCase().includes(q)
  ).slice(0, 6);
}
