import { useEffect, useState } from 'react';
import { supabase } from '../../services/supabase';
import { useProgrammeStore } from '../../stores/programmeStore';
import type { Programme, ProgrammeDay } from '../../types/programme';

export interface VoyageInfo {
  destination?: string | null;
  travelerCount?: number | null;
}

// Charge un programme (store en priorité, sinon Supabase par id de programme ou de voyage) + infos du voyage.
// Lecture seule : aucune écriture, échecs silencieux (l'écran affiche un état « introuvable »).
export function useProgrammeData(id?: string) {
  const cached = useProgrammeStore((s) => s.getProgramme(id ?? ''));
  const [loading, setLoading] = useState(!cached);
  const [dbProgramme, setDbProgramme] = useState<Programme | null>(null);
  const [dbDays, setDbDays] = useState<ProgrammeDay[]>([]);
  const [voyage, setVoyage] = useState<VoyageInfo | null>(null);

  useEffect(() => {
    if (cached || !id) {
      setLoading(false);
      return;
    }
    let alive = true;
    (async () => {
      try {
        let { data: prog } = await supabase.from('programmes').select('*').eq('id', id).maybeSingle();
        if (!prog) {
          const { data } = await supabase.from('programmes').select('*').eq('voyageId', id).maybeSingle();
          prog = data;
        }
        if (prog) {
          const { data: rows } = await supabase
            .from('programme_days')
            .select('*')
            .eq('programmeId', prog.id)
            .order('dayNumber', { ascending: true });
          if (alive) {
            setDbProgramme(prog as Programme);
            setDbDays((rows ?? []) as ProgrammeDay[]);
          }
        }
      } catch {
        /* introuvable */
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [id, cached]);

  const programme = cached?.programme ?? dbProgramme;
  const days = cached?.days ?? dbDays;
  const voyageId = programme?.voyageId;

  useEffect(() => {
    if (!voyageId) return;
    let alive = true;
    (async () => {
      try {
        const { data } = await supabase
          .from('voyages')
          .select('destination, travelerCount')
          .eq('id', voyageId)
          .maybeSingle();
        if (alive && data) setVoyage(data as VoyageInfo);
      } catch {
        /* programme en mémoire : pas de voyage en base */
      }
    })();
    return () => {
      alive = false;
    };
  }, [voyageId]);

  return { programme, days, voyage, loading };
}
