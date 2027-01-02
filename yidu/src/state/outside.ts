import { styleOf } from '@/data/embroidery';
import { planReminders } from '@/domain/reminders';
import { AHEAD, widgetTimeline } from '@/domain/widget';
import { today } from '@/lib/dates';
import { getAccess, NOTIFY, schedule } from '@/lib/notify';
import { showDays } from '@/widgets';
import { useStore } from './store';

/**
 * Записали без екрана: нагадування й віджет рахують ті самі дні, а React, який зазвичай їх оновлює, у тлі може й не запуститись.
 * Чи є «Плюс», тут ще невідомо, але без нього телефон за кордоном і не стежив би.
 */
export async function refreshOutside(): Promise<void> {
  const { trips, travelers, activeId, settings } = useStore.getState();
  const now = today();
  try {
    showDays(widgetTimeline({ trips, travelers, activeId }, now, AHEAD, false), { plus: true, style: styleOf(settings.embroidery) });
  } catch {
    // Віджет наздожене, щойно застосунок відкриють. Нагадування важливіші.
  }
  if (!NOTIFY || (await getAccess()) !== 'granted') return;
  const { limitReminders: limit, passportReminders: passport } = settings;
  await schedule(planReminders({ trips, travelers, now, limit, passport }), 'plus-renewal');
}
