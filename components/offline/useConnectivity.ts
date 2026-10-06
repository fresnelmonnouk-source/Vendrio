import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

const PROBE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const TIMEOUT_MS = 5000;
const POLL_MS = 20000;

// Toute réponse HTTP (même 401/404) prouve que le réseau passe ; seule une erreur/timeout = hors ligne.
async function probe(): Promise<boolean> {
  if (!PROBE_URL) return true; // pas d'URL de sonde : ne jamais bloquer l'utilisateur
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    await fetch(`${PROBE_URL}/auth/v1/health`, { method: 'GET', signal: ctrl.signal });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export interface Connectivity {
  online: boolean;
  /** Heure (HH:MM) du dernier contrôle réussi, ou null si aucun depuis l'ouverture. */
  lastSync: string | null;
  checking: boolean;
  recheck: () => Promise<boolean>;
}

const hhmm = (d: Date) => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

// Détection de connexion sans dépendance native : sonde HTTP à l'ouverture, au retour au premier plan
// et toutes les 20 s. (NetInfo n'est pas installé : à remplacer si la dépendance est ajoutée.)
export function useConnectivity(): Connectivity {
  const [online, setOnline] = useState(true);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const alive = useRef(true);

  const recheck = useCallback(async () => {
    setChecking(true);
    const ok = await probe();
    if (alive.current) {
      setOnline(ok);
      if (ok) setLastSync(hhmm(new Date()));
      setChecking(false);
    }
    return ok;
  }, []);

  useEffect(() => {
    alive.current = true;
    recheck();
    const timer = setInterval(recheck, POLL_MS);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') recheck();
    });
    return () => {
      alive.current = false;
      clearInterval(timer);
      sub.remove();
    };
  }, [recheck]);

  return { online, lastSync, checking, recheck };
}
