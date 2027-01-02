import { addEventListener } from 'expo-linking';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { incoming, type Paper } from '@/lib/papers';
import { useStore } from './store';

/** Чим щойно поділилися із застосунком. Екран квитка забирає це звідси й прочитане стирає. `open`: він уже відкритий. */
export const useInbox = create<{ papers: Paper[]; open: boolean }>(() => ({ papers: [], open: false }));

/**
 * «Поділитись» → «Їду»: відкриває екран квитка. До знайомства екранів ще немає, тож файл чекає в спільній теці.
 * Викликати там, де екрани вже намальовано, інакше після холодного старту роутеру ще нема куди йти.
 */
export function useIncoming() {
  const onboarded = useStore((s) => s.onboarded);
  const { navigate, dismissAll, canDismiss } = useRouter();
  useEffect(() => {
    if (!onboarded) return;
    const look = () => {
      // Про той самий файл iOS каже двічі: посиланням і тим, що застосунок повернувся на екран.
      const { papers: unread, open } = useInbox.getState();
      if (unread.length) return;
      const papers = incoming();
      if (!papers.length) return;
      useInbox.setState({ papers });
      // Звичайний екран не лягає поверх шторки, тому спершу закриваємо її. Незбережене лишається в чернетці.
      if (!open && canDismiss()) dismissAll();
      navigate('/ticket');
    };
    look();
    const state = AppState.addEventListener('change', (next) => next === 'active' && look());
    const link = addEventListener('url', look);
    return () => {
      state.remove();
      link.remove();
    };
  }, [onboarded, navigate, dismissAll, canDismiss]);
}
