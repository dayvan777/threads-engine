import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { readData } from '@/domain/backup';
import * as change from '@/domain/changes';
import type { Data, Settings } from '@/domain/changes';
import { type DraftKey, type DraftOf, type Drafts, readDrafts } from '@/domain/drafts';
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
  settings: s.settings,
});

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
          await storage.setItem(key, value).catch(() => showToast('Не вдалося зберегти зміни. Перевір, чи є вільне місце'));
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
