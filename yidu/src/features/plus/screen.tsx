import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { Button } from '@/components/button';
import { Card, List, Row, Section, STITCHED } from '@/components/card';
import { Toggle } from '@/components/controls';
import { Press } from '@/components/press';
import { Says } from '@/components/says';
import { leave, Sheet, useOpen } from '@/components/sheet';
import { Skeleton } from '@/components/skeleton';
import { T } from '@/components/text';
import { type Style, STYLES, styleOf } from '@/data/embroidery';
import { type PlanId, sayBuy, sayCharge } from '@/domain/shop';
import { haptic } from '@/lib/haptics';
import { NOTIFY } from '@/lib/notify';
import { manage, SHOP } from '@/lib/shop';
import { showToast } from '@/state/overlay';
import { buyPlus, loadOffers, restorePlus, setRemind, usePlus, usePlusStore } from '@/state/plus';
import { allowReminders, useAccess } from '@/state/reminders';
import { useStore } from '@/state/store';
import { HIT, useLayout, useTheme } from '@/theme';
import { Collage, Fabrics } from './collage';
import { Plans } from './plans';

const WEB = process.env.EXPO_OS === 'web';

/** Патерн: пропозиція. Спершу приміряти, потім що безкоштовне завжди, далі ціни, внизу точна сума і кнопка. */
export function PlusScreen() {
  const { from, style: asked } = useLocalSearchParams<{ from?: string; style?: string }>();
  const saved = useStore((s) => s.settings.embroidery);
  // Прийшли по конкретну вишивку: саме її й приміряємо.
  const [style, setStyle] = useState(STYLES.find((s) => s.id === asked) ?? styleOf(saved));
  const door = DOORS.find((d) => d.from === from);
  return usePlus() ? <Thanks style={style} door={door} /> : <Offers style={style} door={door} onStyle={setStyle} />;
}

/** Звідки прийшли: що показати першим і куди повернути після покупки. */
const DOORS = [
  { from: 'embroidery', first: 'Усі десять вишивок', back: 'Повернутись до вишивки' },
  { from: 'look', first: 'Зимові й вечірні картки', back: 'Повернутись до картки' },
  { from: 'photos', first: 'Усі знайдені поїздки одразу', back: 'Повернутись до поїздок' },
  { from: 'timeline', first: 'Усі знайдені поїздки одразу', back: 'Повернутись до поїздок' },
  { from: 'icon', first: 'Віджети й іконки', back: 'Повернутись до іконок' },
  { from: 'widgets', first: 'Віджети й іконки', back: 'Повернутись до віджетів' },
  { from: 'auto', first: 'Кордон відмічається сам', back: 'Повернутись до налаштувань' },
] as const;
type Door = (typeof DOORS)[number];

const INSIDE = [
  { icon: 'needle-fill', tone: 'red', title: 'Усі десять вишивок', subtitle: 'На рушнику, картках і віджеті' },
  {
    icon: 'images-fill',
    tone: 'blue',
    title: 'Усі знайдені поїздки одразу',
    subtitle: 'З фото і з Google Карт, одним дотиком. По одній безкоштовно',
  },
  {
    icon: 'map-pin-fill',
    tone: 'green',
    title: 'Кордон відмічається сам',
    subtitle: 'Телефон у кишені, а Їду спитає про штамп або запише поїздку',
  },
  { icon: 'device-mobile-fill', tone: 'navy', title: 'Віджети й іконки', subtitle: 'Вишиті, нічні, з Клеком' },
  { icon: 'sparkle-fill', tone: 'plum', title: 'Зимові й вечірні картки', subtitle: 'Для сторіс і шпалер' },
] as const;

type Trouble = 'failed' | 'waiting' | null;
const TROUBLE: Record<Exclude<Trouble, null>, string> = {
  failed: 'Оплата не пройшла. Гроші не списано. Перевір картку в Параметрах iPhone і спробуй ще раз.',
  waiting: 'Запит пішов на схвалення. Щойно його підтвердять, Плюс відкриється сам.',
};

function Offers({ style, door, onStyle }: { style: Style; door?: Door; onStyle: (style: Style) => void }) {
  const theme = useTheme();
  const open = useOpen();
  const { compact } = useLayout();
  const { height } = useWindowDimensions();
  const { offers, status, remind } = usePlusStore();
  const access = useAccess((s) => s.access);
  const [picked, setPicked] = useState<PlanId>('year');
  const [busy, setBusy] = useState(false);
  const [trouble, setTrouble] = useState<Trouble>(null);
  useEffect(() => void loadOffers(), []);

  const offer = offers.find((o) => o.id === picked) ?? offers[0];
  const inside = [...INSIDE].sort((a, b) => Number(b.title === door?.first) - Number(a.title === door?.first));
  // На низькому екрані друга кнопка лежить у кінці сторінки, щоб ціни було видно.
  const low = compact && height < 740;

  const buy = async () => {
    if (!offer || busy) return;
    setBusy(true);
    setTrouble(null);
    try {
      const result = await buyPlus(offer.id);
      if (result === 'waiting') setTrouble('waiting');
      if (result === 'bought') {
        haptic.success();
        // Обіцяне нагадування без дозволу не прийде, тож питаємо саме тепер, коли зрозуміло навіщо.
        if (NOTIFY && remind && offer.trial > 0 && access === 'ask') void allowReminders();
      }
    } catch {
      haptic.warning();
      setTrouble('failed');
    }
    setBusy(false);
  };
  const restore = async () => {
    try {
      if (!(await restorePlus())) showToast(SHOP ? 'Покупок за цим Apple Account не знайшлось' : 'У прикладі покупок ще не знайшлось');
    } catch {
      showToast('App Store не відповів. Спробуй ще раз');
    }
  };
  const without = <Button kind="secondary" label="Лишитись без Плюса" onPress={leave} style={!compact && { flex: 2 }} />;

  return (
    <Sheet
      title="Їду Плюс"
      action={
        <Press onPress={restore} accessibilityLabel="Відновити" style={{ minHeight: HIT, paddingHorizontal: 8, justifyContent: 'center' }}>
          <T v="smallStrong" color={theme.sub} style={STITCHED}>
            Відновити
          </T>
        </Press>
      }
      footer={
        offer && (
          <>
            {trouble ? (
              <T v="smallStrong" role="alert" color={trouble === 'failed' ? theme.text.stop : theme.ink} center>
                {TROUBLE[trouble]}
              </T>
            ) : (
              <T v="smallStrong" color={theme.ink} center accessibilityLiveRegion="polite">
                {compact ? sayCharge(offer).replace('. ', '.\n') : sayCharge(offer)}
              </T>
            )}
            <View style={{ flexDirection: compact ? 'column' : 'row-reverse', gap: compact ? 8 : 12 }}>
              <Button
                kind="go"
                label={busy ? 'Чекаємо App Store…' : sayBuy(offer)}
                disabled={busy}
                onPress={buy}
                style={!compact && { flex: 3 }}
              />
              {!low && without}
            </View>
          </>
        )
      }
    >
      <View style={{ gap: 10 }}>
        <Collage style={style} />
        <T v="smallStrong" color={theme.sub} center accessibilityLiveRegion="polite">
          {`${style.title} вишивка. Приміряй іншу:`}
        </T>
        <Fabrics value={style} onChange={onStyle} />
      </View>
      <Says mood="happy">Дні, план і кордон безкоштовні для всієї родини. Завжди.</Says>
      {offers.length > 0 ? (
        <Plans offers={offers} value={offer.id} disabled={busy} onChange={(id) => (setPicked(id), setTrouble(null))} />
      ) : status === 'failed' ? (
        <Card style={{ gap: 14 }}>
          <T v="strong">App Store зараз не відповідає</T>
          <T color={theme.sub}>Тому цін поки немає. Перевір інтернет і спробуй ще раз.</T>
          <Button kind="secondary" label="Спробувати ще раз" onPress={() => void loadOffers()} />
        </Card>
      ) : (
        <View style={{ gap: 12 }}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} height={81} />
          ))}
        </View>
      )}
      {!SHOP && (
        <T v="small" color={theme.sub} center>
          {`${WEB ? 'У браузері' : 'В Expo Go'} покупка несправжня: гроші не списуються, а Плюс відкриється до кінця відвідин. Ціни орієнтовні.`}
        </T>
      )}
      <Section title="Що всередині">
        <List>
          {inside.map((row) => (
            <Row key={row.title} {...row} />
          ))}
        </List>
      </Section>
      {NOTIFY && offer && offer.trial > 0 && (
        <List>
          <Toggle title="Нагадати перед списанням" subtitle="За два дні до кінця безкоштовного часу" value={remind} onChange={setRemind} />
        </List>
      )}
      <View style={{ gap: 4 }}>
        <T v="small" color={theme.sub}>
          {`${offer?.family ? 'Річний Плюс і Плюс назавжди працюють для «Сімейної групи» Apple. ' : ''}Гроші списує App Store після підтвердження. Підписка поновлюється сама, якщо не скасувати її щонайменше за добу до кінця строку: Параметри iPhone, твоє ім’я, «Підписки».`}
        </T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 20 }}>
          {[
            { label: 'Умови користування', href: '/article/terms' },
            { label: 'Приватність', href: '/article/privacy' },
          ].map(({ label, href }) => (
            <Press
              key={href}
              accessibilityRole="link"
              accessibilityLabel={label}
              onPress={() => open(href as '/article/terms')}
              style={{ minHeight: HIT, justifyContent: 'center' }}
            >
              <T v="smallStrong" color={theme.text.go} style={STITCHED}>
                {label}
              </T>
            </Press>
          ))}
        </View>
      </View>
      {low && without}
    </Sheet>
  );
}

/** Після покупки: подяка і що спробувати першим. */
function Thanks({ style, door }: { style: Style; door?: Door }) {
  const theme = useTheme();
  const open = useOpen();
  return (
    <Sheet
      title="Плюс твій"
      footer={
        door ? (
          <Button icon="check" label={door.back} onPress={leave} />
        ) : (
          <Button icon="needle-fill" label="Вибрати вишивку" onPress={() => open('/embroidery')} />
        )
      }
    >
      <Collage style={style} />
      <Says mood="happy" cheer={1}>
        Дякую! Тепер усі нитки в нас з тобою. З чого почнемо?
      </Says>
      <List>
        <Row
          icon="images-fill"
          tone="blue"
          title="Знайти поїздки у фото"
          subtitle="Рушник вишиється за хвилину"
          onPress={() => open('/photos')}
        />
        <Row
          icon="palette-fill"
          tone="plum"
          title="Вибрати іконку"
          subtitle="Клек, ніч, соняшник і ще кілька"
          onPress={() => open('/icons')}
        />
        <Row
          icon="device-mobile-fill"
          tone="navy"
          title="Поставити віджет"
          subtitle="Число видно, коли застосунок закрито"
          onPress={() => open('/widgets')}
        />
      </List>
      {SHOP ? (
        <List>
          <Row
            icon="receipt-fill"
            tone="green"
            title="Керувати підпискою"
            subtitle="Змінити або скасувати, у вікні App Store"
            onPress={() => void manage().catch(() => showToast('App Store не відповів. Спробуй ще раз'))}
          />
        </List>
      ) : (
        <T v="small" color={theme.sub} center>
          Це приклад: гроші не списано, і після перезапуску Плюс знову закриється.
        </T>
      )}
    </Sheet>
  );
}
