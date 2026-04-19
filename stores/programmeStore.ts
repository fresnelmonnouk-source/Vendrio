import { create } from 'zustand';
import { Programme, ProgrammeDay } from '../types/programme';

interface ProgrammeState {
  programmes: Record<string, { programme: Programme; days: ProgrammeDay[] }>;
  setProgramme: (programme: Programme, days: ProgrammeDay[]) => void;
  getProgramme: (id: string) => { programme: Programme; days: ProgrammeDay[] } | null;
}

export const useProgrammeStore = create<ProgrammeState>((set, get) => ({
  programmes: {},

  setProgramme: (programme, days) =>
    set(state => ({
      programmes: { ...state.programmes, [programme.id]: { programme, days } },
    })),

  getProgramme: (id) => get().programmes[id] ?? null,
}));
