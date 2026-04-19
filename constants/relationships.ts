import { Relationship } from '../types/user';

export const RELATIONSHIP_LABELS: Record<Relationship, { label: string; icon: string; consent: string }> = {
  spouse: {
    label: 'Conjoint(e)',
    icon: 'heart-outline',
    consent:
      'Je certifie avoir obtenu le consentement explicite de mon conjoint(e) pour enregistrer ses données personnelles dans cette application.',
  },
  child: {
    label: 'Enfant',
    icon: 'happy-outline',
    consent:
      'Je certifie être le représentant légal de cet enfant et autorise l\'enregistrement de ses données dans cette application.',
  },
  other: {
    label: 'Autre proche',
    icon: 'people-outline',
    consent:
      'Je certifie avoir obtenu le consentement explicite de cette personne pour enregistrer ses données personnelles dans cette application.',
  },
};
