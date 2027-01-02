import { AccessoryWidgetBackground, Text } from '@expo/ui/swift-ui';
import { containerBackground, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import { styleOf } from '../data/embroidery';
import { NOBODY } from '../domain/widget-empty';
import { whole } from './layout';
import type { DaysProps, Family, Look, painter, Tables } from './place';
import { clothOf } from './skins';
import type { Draw } from './swiftui';

/** Що людина вибрала в налаштуваннях самого віджета: довгий дотик, «Редагувати віджет». */
export type Choice = { who?: string; look?: Look };

/** Скільки днів лишилось: початковий екран, заблокований екран, StandBy. */
const Days = (props: DaysProps, env: WidgetEnvironment<Choice | undefined> & { showsContainerBackground?: boolean }) => {
  'widget';
  const draw = '@draw' as unknown as typeof Draw;
  const { days } = ('@painter' as unknown as typeof painter)('@tables' as unknown as Tables);
  const family = (env.widgetFamily ?? 'systemSmall') as Family;
  const scene = days(props, {
    family,
    dark: env.colorScheme === 'dark',
    // Заблокований екран, тонований початковий і StandBy прибирають тло, тоді кольори дає сама система.
    plain: env.widgetRenderingMode !== 'fullColor' || env.showsContainerBackground === false,
    look: env.configuration?.look ?? 'road',
    who: env.configuration?.who ?? undefined,
  });
  // Цей рядок система завжди пише своїм шрифтом.
  if (family === 'accessoryInline') return <Text modifiers={[widgetURL(scene.url)]}>{scene.said}</Text>;
  return draw(
    scene,
    [containerBackground(scene.sky || '#00000000', 'widget'), widgetURL(scene.url)],
    family === 'accessoryCircular' ? <AccessoryWidgetBackground /> : null,
  );
};

/** Поки даних немає, віджет показує лише запрошення. */
export const invitation: DaysProps = { ...NOBODY, plus: false, cloth: clothOf(styleOf('naddnipro')), k: 0.93, lock: 72 };

/** Безкоштовний завжди: дні того, кого вибрано в застосунку, у клаптиковому краєвиді. */
export const daysWidget = createWidget<DaysProps>('DaysWidget', whole(Days), invitation);
/** Той самий малюнок, але чиї дні й у якому вигляді, вибирає людина. Параметри віджета є з iOS 17. */
export const personWidget = createWidget<DaysProps, Choice>('PersonWidget', whole(Days), invitation);
