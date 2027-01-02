import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { readData } from '@/domain/backup';
import * as change from '@/domain/changes';
import type { Data, Settings } from '@/domain/changes';
import { type DraftKey, type DraftOf, type Drafts, readDrafts } from '@/domain/drafts';
import { amendPocket, keepPocket, type Pass, recordPocket, undoPocket } from '@/domain/pocket';
import type { Traveler, Trip } from '@/domain/travel';
import type { Day } from '@/lib/dates';
import { newId } from '@/lib/id';
import { storage } from '@/lib/storage';
import { showToast } from './overlay';

type Actions = {
  /** Збережені дані прочитано: можна показувати і записувати. */
  ready: boolean;
  /** Дані на диску є, але прочитати їх не вийшло. */
  lost: boolean;
  onboarded: boolean;
  /** Незбережене введення: переживає закриту шторку і вимкнений застосунок. */
  drafts: Drafts;
  keepDraft: <K extends DraftKey>(key: K, value: DraftOf[K] | null) => void;
  start: (data: Data) => void;
  setActive: (id: string) => void;
  saveTraveler: (traveler: Traveler) => void;
  removeTraveler: (id: string) => void;
  saveTrip: (trip: Trip) => void;
  removeTrip: (id: string) => void;
  checkIn: (input: change.CheckIn) => void;
  checkOut: (travelerIds: string[], on: Day) => void;
  /** Записане без дотику: записати, підтвердити, скасувати, виправити. */
  recordPocket: (who: string[], passes: Pass[]) => void;
  keepPocket: () => void;
  undoPocket: () => void;
  amendPocket: (change: Parameters<typeof amendPocket>[1]) => void;
  toggleCheck: (tripId: string, itemId: string) => void;
  startQueue: (session: change.QueueSession) => void;
  stopQueue: (report: change.QueueReport | null) => void;
  set: (settings: Partial<Settings>) => void;
  /** Повертає попередній стан: для «Скасувати». */
  restore: (data: Data) => void;
  reset: () => void;
};

export type Store = Data & Actions;

export const pickData = (s: Data): Data => ({
  travelers: s.travelers,
  activeId: s.activeId,
  trips: s.trips,
  checks: s.checks,
  reports: s.reports,
  queue: s.queue,
  pocket: s.pocket,
  settings: s.settings,
});

/** Чи ліг на диск останній запис. */
let saving: Promise<boolean> = Promise.resolve(true);
/** У тлі iPhone дає застосунку лічені секунди, тож дочекатись диска треба явно. false: місця немає, зміна лише в пам'яті. */
export const saved = (): Promise<boolean> => saving;

export const useStore = create<Store>()(
  persist(
    (set) => ({
      ...change.emptyData(),
      ready: false,
      lost: false,
      onboarded: false,
      drafts: {},
      keepDraft: (key, value) => set((s) => ({ drafts: { ...s.drafts, [key]: value ? { at: Date.now(), value } : undefined } })),
      start: (data) => set({ ...data, onboarded: true, drafts: {} }),
      setActive: (activeId) => set({ activeId }),
      saveTraveler: (traveler) => set((s) => change.saveTraveler(pickData(s), traveler)),
      removeTraveler: (id) => set((s) => change.removeTraveler(pickData(s), id)),
      saveTrip: (trip) => set((s) => change.saveTrip(pickData(s), trip)),
      removeTrip: (id) => set((s) => change.removeTrip(pickData(s), id)),
      checkIn: (input) => set((s) => change.checkIn(pickData(s), input)),
      checkOut: (ids, on) => set((s) => change.checkOut(pickData(s), ids, on, newId)),
      recordPocket: (who, passes) => set((s) => recordPocket(pickData(s), who, passes)),
      keepPocket: () => set((s) => keepPocket(pickData(s))),
      undoPocket: () => set((s) => undoPocket(pickData(s))),
      amendPocket: (fix) => set((s) => amendPocket(pickData(s), fix)),
      toggleCheck: (tripId, itemId) => set((s) => change.toggleCheck(pickData(s), tripId, itemId)),
      startQueue: (queue) => set({ queue }),
      stopQueue: (report) => set((s) => ({ queue: null, reports: report ? [report, ...s.reports].slice(0, 50) : s.reports })),
      set: (settings) => set((s) => ({ settings: { ...s.settings, ...settings } })),
      restore: (data) => set({ ...data, onboarded: true }),
      reset: () => set({ ...change.emptyData(), onboarded: false, drafts: {}, ready: true, lost: false }),
    }),
    {
      name: 'yidu',
      version: 1,
      storage: createJSONStorage(() => ({
        ...storage,
        setItem: async (key, value) => {
          // Поки диск не прочитано, писати не можна: порожній старт затер би цілі дані.
          if (!useStore.getState().ready) return;
          saving = storage.setItem(key, value).then(
            () => true,
            () => (showToast('Не вдалося зберегти зміни. Перевір, чи є вільне місце'), false),
          );
          await saving;
        },
      })),
      partialize: (s) => ({ onboarded: s.onboarded, data: pickData(s), drafts: s.drafts }),
      merge: (saved, current) => {
        const s = saved as { onboarded?: boolean; data?: unknown; drafts?: unknown } | undefined;
        const data = readData(s?.data);
        const onboarded = s?.onboarded === true;
        if (onboarded && !data) throw new Error('Знайомство було, а людей у записі немає');
        return { ...current, ...data, onboarded, drafts: readDrafts(s?.drafts, Date.now()), ready: true, lost: false };
      },
      migrate: () => {
        throw new Error('Запис зроблено в іншій версії');
      },
      onRehydrateStorage: () => (_, error) => {
        if (error) useStore.setState({ lost: true });
      },
    },
  ),
);
