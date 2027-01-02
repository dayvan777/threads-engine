import { useState } from 'react';
import { Button } from '@/components/button';
import { List, Row } from '@/components/card';
import { DateInput } from '@/components/date-input';
import { Form, useForm } from '@/components/form';
import { LinkRow } from '@/components/link';
import { leave, Sheet, useOpen } from '@/components/sheet';
import { T } from '@/components/text';
import { PAID_NOTE, shop } from '@/data/shops';
import { CARD_AT } from '@/domain/reminders';
import { type ISODate, toDay } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { NOTIFY } from '@/lib/notify';
import { dayMonthSmart, days } from '@/lib/uk';
import { useToday } from '@/state/hooks';
import { showToast } from '@/state/overlay';
import { allowReminders, useAccess } from '@/state/reminders';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme';

/** Рік дії та ще трохи: картку можна купити й наперед. */
const FAR = 430;

/** Строк Зеленої картки на авто: записати раз, далі про нього пам'ятає Їду. */
export function GreenCardSheet() {
  const theme = useTheme();
  const today = useToday();
  const fields = useForm();
  const saved = useStore((s) => s.settings.greenCard);
  const [until, setUntil] = useState<ISODate | undefined>(saved ?? undefined);
  const access = useAccess((s) => s.access);

  const keep = (greenCard: ISODate | null, said: string) => {
    const before = useStore.getState().settings.greenCard;
    useStore.getState().set({ greenCard });
    leave();
    showToast(said, () => useStore.getState().set({ greenCard: before }));
  };
  const save = () => {
    if (!fields.valid() || !until) return;
    haptic.success();
    keep(until, `Зелена картка діє до ${dayMonthSmart(toDay(until), today)}`);
    // Людина щойно попросила нагадати: саме час спитати дозвіл.
    if (NOTIFY && access === 'ask') void allowReminders();
  };

  return (
    <Sheet title="Зелена картка" footer={<Button icon="check" label="Записати строк" onPress={save} />}>
      <T v="lead" color={theme.sub}>
        {`За ${days(CARD_AT)} до кінця нагадаю оформити нову. А в зборах побачиш, чи вистачить її на поїздку.`}
      </T>
      <Form form={fields}>
        <DateInput
          label="Діє до"
          spoken="До якого числа діє Зелена картка"
          value={until}
          onChange={setUntil}
          hint="Останній день, указаний у полісі. Якщо авто кілька, візьми найближчий."
          required="Напиши останній день дії, щоб було про що нагадати."
          check={(iso) => {
            const ahead = toDay(iso) - today;
            if (ahead < 0) return 'Цей день уже минув. Запиши строк нової картки.';
            return ahead > FAR ? 'Зелену картку оформлюють щонайбільше на рік. Перевір дату.' : null;
          }}
        />
      </Form>
      <More />
      {saved && (
        <List>
          <Row icon="trash" title="Прибрати строк" danger onPress={() => keep(null, 'Строк прибрано')} />
        </List>
      )}
    </Sheet>
  );
}

/** Окремо, бо відкриває статтю зі шторки: що саме робити зі шторкою, знає вона сама. */
function More() {
  const open = useOpen();
  const buy = shop('green-card');
  return (
    <List>
      <LinkRow icon="car-fill" tone="green" title="Оформити нову" subtitle={buy.paid ? PAID_NOTE : buy.label} url={buy.url} />
      <Row icon="book-open-text-fill" tone="navy" title="Що ще треба для авто за кордоном" onPress={() => open('/article/car')} />
    </List>
  );
}
