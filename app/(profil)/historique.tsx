import { Redirect, type Href } from 'expo-router';

// « Voyages passés » vit dans l'onglet Voyages (segment « Passés », filtres Tous / année / À noter).
// Cet écran historique était un doublon : on redirige pour garder les anciens liens valides.
export default function HistoriqueScreen() {
  return <Redirect href={'/mes-voyages' as Href} />;
}
