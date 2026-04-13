import * as Sentry from '@sentry/react-native';

/**
 * Initialise Sentry pour la capture d'erreurs en production.
 * À appeler au tout début de l'application (dans l'entry point ou _layout.tsx).
 */
export const initSentry = () => {
    const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

    if (!dsn) {
        console.warn('[Sentry] DSN manquant dans le .env. Sentry est désactivé.');
        return;
    }

    Sentry.init({
        dsn,
        // Active le mode debug uniquement en développement pour diagnostiquer Sentry
        debug: __DEV__,
        // Taux d'échantillonnage pour les traces (1.0 = 100% des transactions capturées)
        tracesSampleRate: 1.0,
    });

    console.log('[Sentry] Initialisé avec succès.');
};