import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import type Svg from 'react-native-svg';
import { flatCard } from '@/art/cards';
import { kinCard } from '@/art/cards/kin';
import { QR_ROOM } from '@/art/qr';
import { Picture } from '@/components/art';
import { Button, Chip, Chips, IconButton } from '@/components/button';
import { Card, List, Section } from '@/components/card';
import { Input, Toggle } from '@/components/controls';
import { Icon, type IconName } from '@/components/icon';
import { SubPage } from '@/components/page';
import { Says } from '@/components/says';
import { T } from '@/components/text';
import { styleOf } from '@/data/embroidery';
import { shareable } from '@/domain/kin';
import { SavedPicture } from '@/features/share/saved';
import { haptic } from '@/lib/haptics';
import { CAN_SAVE, sharePicture, type Shot } from '@/lib/picture';
import { sendText } from '@/lib/send';
import { clockTime } from '@/lib/uk';
import { useWidth } from '@/lib/width';
import { letter, linkTo, readKinCode, snapshotCode } from '@/live/code';
import { linkCode } from '@/live/links';
import { SERVER } from '@/live/server';
import { useActive, useNow, useToday } from '@/state/hooks';
import { shareDays, stopSharing, useKin, useKinList } from '@/state/kin';
import { askConfirm, showToast } from '@/state/overlay';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme';
import { kinRows } from './section';

/** Патерн: деталі. Спершу рідні, які вже є, потім мій код, унизу поле для чужого. */
export function KinScreen() {
  const today = useToday();
  const list = useKinList();
  return (
    <SubPage title="Рідні" note="Скільки кому лишилось і хто коли вдома. Без зайвих дзвінків.">
      {list.length > 0 && (
        <Section title="Їхні дні">
          <List>{kinRows(list, today)}</List>
        </Section>
      )}
      <MyCode />
      <TheirCode />
    </SubPage>
  );
}

function MyCode() {
  const theme = useTheme();
  const today = useToday();
  const now = useNow(60_000);
  const me = useActive();
  const { travelers, trips, settings } = useStore();
  const mine = useKin((s) => s.mine);
  const [who, setWho] = useState(() => mine?.who.filter((id) => travelers.some((t) => t.id === id)) ?? [me.id]);
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState<Shot | null>(null);
  const picture = useRef<Svg>(null);

  const link = mine?.link && mine.sent !== null ? mine.link : null;
  // Час у коді міняється раз на день, інакше вишивка перешивалась би щохвилини.
  const { code, card, art } = useMemo(() => {
    const code = link ? linkCode(link) : snapshotCode(shareable({ travelers, trips }, who, today, new Date().setHours(0, 0, 0, 0)));
    if (linkTo(code).length > QR_ROOM) return { code, card: null, art: [] };
    const names = travelers
      .filter((t) => who.includes(t.id))
      .map((t) => t.name)
      .join(', ');
    const card = kinCard({ link: linkTo(code), names, style: styleOf(settings.embroidery) });
    return { code, card, art: flatCard(card) };
  }, [link, travelers, trips, who, today, settings.embroidery]);
  const [width, onLayout] = useWidth();

  const toggle = (id: string) => {
    const next = who.includes(id) ? who.filter((x) => x !== id) : [...who, id];
    if (!next.length) return showToast('Хоч одна людина має лишитись у коді');
    setWho(next);
    if (link) void shareDays(next);
  };
  const live = async (on: boolean) => {
    if (!on)
      return askConfirm({
        title: 'Забрати доступ до моїх днів?',
        message: 'Дні зникнуть із сервера, а рідні побачать, що ти їх більше не показуєш. Цей код уже не запрацює.',
        action: 'Забрати доступ',
        onConfirm: () =>
          void stopSharing().then((said) =>
            showToast(said === 'ok' ? 'Доступ забрано' : "Сервер не відповідає. Спробуй ще раз, коли буде зв'язок"),
          ),
      });
    setBusy(true);
    const said = await shareDays(who);
    setBusy(false);
    if (said === 'ok') haptic.success();
    else showToast('Сервер не відповідає. Поки що працює код без оновлень');
  };
  const send = async () => {
    if (!card) return;
    const shot: Shot = { svg: picture.current, art, width: card.width, height: card.height, name: 'card-ridni' };
    if (!CAN_SAVE) return setShown(shot);
    try {
      await sharePicture(shot);
    } catch {
      showToast('Картинка не вийшла. Спробуй ще раз');
    }
  };

  return (
    <Section title="Мої дні для рідних">
      {travelers.length > 1 && (
        <Chips label="Чиї дні показати" multi>
          {travelers.map((t) => (
            <Chip key={t.id} multi label={t.name} selected={who.includes(t.id)} onPress={() => toggle(t.id)} />
          ))}
        </Chips>
      )}
      {card ? (
        <View
          onLayout={onLayout}
          accessible
          accessibilityRole="image"
          accessibilityLabel={card.spoken}
          style={[FRAME, { boxShadow: `0px 5px 0px ${theme.edge}, ${theme.shadow}` }]}
        >
          {width > 0 && (
            <View style={{ borderRadius: 21, borderCurve: 'continuous', overflow: 'hidden' }}>
              <Picture
                ref={picture}
                art={art}
                box={{ x: 0, y: 0, width: card.width, height: card.height }}
                width={width - 12}
                height={((width - 12) * card.height) / card.width}
              />
            </View>
          )}
        </View>
      ) : (
        <Says>Поїздок стільки, що QR вийшов би задрібним. Надішли код повідомленням.</Says>
      )}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button
          style={{ flex: 1 }}
          kind="go"
          icon="paper-plane-tilt-fill"
          label="Надіслати код"
          onPress={() => void sendText(letter(code))}
        />
        {card && (
          <IconButton size={58} icon="qr-code" label={CAN_SAVE ? 'Надіслати картинкою' : 'Зберегти картинку'} onPress={() => void send()} />
        )}
      </View>
      {SERVER && !settings.sample && (
        <List>
          <Toggle
            icon="broadcast-fill"
            tone="green"
            title="Оновлювати в рідних самому"
            subtitle={
              busy
                ? 'Надсилаємо дні'
                : link
                  ? `Надіслано ${mine!.sentAt > now - 86_400_000 ? `о ${clockTime(mine!.sentAt)}` : 'раніше'}. Нова поїздка з'явиться в них сама`
                  : 'Дні шифрує цей телефон, а ключ є лише в самому коді'
            }
            value={link !== null || busy}
            onChange={(on) => void live(on)}
          />
        </List>
      )}
      <Card style={{ gap: 14 }}>
        <Fact icon="user-fill" title="Рідні побачать" line="ім'я, країни й дати поїздок за пів року, підставу і строк паспорта" />
        <Fact
          icon="lock-simple-fill"
          title="Не побачать"
          line="пункт пропуску, транспорт і з ким ти їдеш. Номера паспорта в застосунку немає взагалі"
        />
        {!link && (
          <Fact
            icon="calendar-check-fill"
            title="Працює без інтернету"
            line="дні лежать у самому коді. Після нової поїздки надішли новий"
          />
        )}
      </Card>
      {shown && card && <SavedPicture shot={shown} label={card.spoken} onClose={() => setShown(null)} />}
    </Section>
  );
}

const FRAME = {
  width: '100%',
  maxWidth: 440,
  minHeight: 320,
  marginHorizontal: 'auto',
  marginBottom: 5,
  padding: 6,
  borderRadius: 26,
  borderCurve: 'continuous',
  backgroundColor: '#FFFFFF',
} as const;

function Fact({ icon, title, line }: { icon: IconName; title: string; line: string }) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <Icon name={icon} size={22} color={theme.sub} />
      <View style={{ flex: 1, gap: 2 }}>
        <T v="strong">{title}</T>
        <T v="small" color={theme.sub}>
          {line}
        </T>
      </View>
    </View>
  );
}

function TheirCode() {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const open = () => {
    const found = readKinCode(text);
    if (!found) return setError('Тут немає коду. Скопіюй повідомлення від рідних повністю.');
    setText('');
    router.push(`/r?f=${found.code}`);
  };
  return (
    <Section title="Маєш код від рідних?">
      <Card style={{ gap: 16 }}>
        <Input
          label="Код від рідних"
          value={text}
          onChangeText={(next) => {
            setText(next);
            setError(null);
          }}
          error={error}
          hint="Можна вставити ціле повідомлення"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
          onSubmitEditing={open}
        />
        <Button kind="secondary" icon="heart-fill" label="Відкрити код" onPress={open} />
      </Card>
    </Section>
  );
}
