import { Mixpanel } from 'mixpanel-react-native';

const MIXPANEL_TOKEN = process.env.EXPO_PUBLIC_MIXPANEL_TOKEN;

// Instance unique
let mixpanel: Mixpanel | null = null;

export const initAnalytics = async () => {
    if (!MIXPANEL_TOKEN) {
        return;
    }

    try {
        mixpanel = new Mixpanel(MIXPANEL_TOKEN, true);
        await mixpanel.init();
    } catch (error) {
        console.error('[Analytics] Erreur lors de l\'initialisation de Mixpanel:', error);
    }
};

/**
 * Traque un événement spécifique.
 */
export const trackEvent = (eventName: string, properties?: Record<string, any>) => {
    if (mixpanel) {
        mixpanel.track(eventName, properties);
    }
};

/**
 * Identifie un utilisateur de façon unique après sa connexion ou inscription.
 */
export const identifyUser = (userId: string, traits?: Record<string, any>) => {
    if (mixpanel) {
        mixpanel.identify(userId);
        if (traits) {
            mixpanel.getPeople().set(traits);
        }
    }
};

export const analyticsService = {
    init: initAnalytics,
    track: trackEvent,
    identify: identifyUser,
};