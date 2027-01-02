import { router } from 'expo-router';
import { AppIcon } from '@/components/app-icon';
import { List, Row, Section } from '@/components/card';
import { Toggle } from '@/components/controls';
import { APP_ICONS } from '@/data/app-icons';
import { play } from '@/lib/sounds';
import { useWorn } from '@/state/app-icon';
import { useStore } from '@/state/store';

/** Вібрації в браузері немає, тож і перемикача там немає. */
const NATIVE = process.env.EXPO_OS !== 'web';

/** Як Їду відгукується і як виглядає на екрані телефона. */
export function FeelSection() {
  const { haptics, sounds } = useStore((s) => s.settings);
  const set = useStore((s) => s.set);
  const { kind, style } = useWorn();
  const change = (on: boolean) => {
    set({ sounds: on });
    if (on) play('clack');
  };
  return (
    <Section title="Дрібниці">
      <List>
        {NATIVE && (
          <Toggle
            icon="vibrate-fill"
            tone="plum"
            title="Вібрація"
            subtitle="Легкий відгук на дотик і штамп"
            value={haptics}
            onChange={(on) => set({ haptics: on })}
          />
        )}
        <Toggle icon="speaker-high-fill" tone="green" title="Звуки" subtitle="Штамп, чай і дзьоб Клека" value={sounds} onChange={change} />
        <Row
          lead={<AppIcon size={36} kind={kind} embroidery={style} />}
          title="Іконка застосунку"
          subtitle={APP_ICONS.find((i) => i.kind === kind)?.title}
          onPress={() => router.push('/icons')}
        />
      </List>
    </Section>
  );
}
