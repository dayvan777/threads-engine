import { Gauge, HStack, Image, Rectangle, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  accessibilityElement,
  accessibilityLabel,
  background,
  containerBackground,
  dynamicTypeSize,
  font,
  foregroundStyle,
  frame,
  gaugeStyle,
  lineLimit,
  minimumScaleFactor,
  padding,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import type { WidgetProps } from '@/domain/widget';
import { EMPTY } from '../domain/widget-empty';
import { type Tones, tonesOf } from './colors';

export type DaysWidgetProps = WidgetProps & { tones: Tones };

/**
 * Скільки днів лишилось: початковий екран і заблокований екран.
 * Функція виконується окремо від застосунку, тому нічого ззовні, крім @expo/ui, тут брати не можна.
 * Як це виглядає, видно в застосунку: features/widgets/previews.tsx малює те саме тими самими розмірами.
 */
const Days = (props: DaysWidgetProps, env: WidgetEnvironment & { showsContainerBackground?: boolean }) => {
  'widget';
  const tone = props.tones[env.colorScheme === 'dark' ? 'dark' : 'light'];
  // Заблокований екран, тонований початковий і StandBy прибирають тло, тоді кольори дає сама система.
  const plain = env.widgetRenderingMode !== 'fullColor' || env.showsContainerBackground === false;
  const ink = plain ? ({ type: 'hierarchical', style: 'primary' } as const) : tone.ink;
  const sub = plain ? ({ type: 'hierarchical', style: 'secondary' } as const) : tone.sub;
  const empty = plain ? ({ type: 'hierarchical', style: 'tertiary' } as const) : tone.empty;

  // Шрифти застосунку. У ціль віджета їх кладе plugins/with-widget-fonts.js.
  const text = (size: number) => font({ family: 'DINish-Medium', size });
  const strong = (size: number) => font({ family: 'DINish-Bold', size });
  /** Рядок може трохи вирости разом із системним шрифтом, а далі стискається, щоб не вилізти за край. */
  const fit = [lineLimit(1), minimumScaleFactor(0.75), dynamicTypeSize({ max: 'xLarge' as const })];

  const open = widgetURL('yidu:///');
  const spoken = accessibilityLabel([props.name, props.headline, props.number, props.line].filter(Boolean).join(' '));

  /** У Dela над цифрами й під ними третина розміру порожня: без від'ємних полів рядки розлазяться. */
  const digits = (size: number) => (
    <Text
      modifiers={[
        font({ family: 'DelaGothicOne-Regular', size }),
        dynamicTypeSize('large'),
        foregroundStyle(ink),
        lineLimit(1),
        minimumScaleFactor(0.5),
        padding({ top: -0.34 * size, bottom: -0.35 * size, leading: -0.04 * size }),
      ]}>
      {props.number}
    </Text>
  );
  const bars = (height: number) => (
    <HStack alignment="bottom" spacing={1} modifiers={[frame({ height, alignment: 'bottom' })]}>
      {props.bars.split('').map((on, i) => (
        <Rectangle key={i} modifiers={[foregroundStyle(on === '1' ? ink : empty), frame({ height: on === '1' ? height : Math.max(2, Math.round(height * 0.22)) })]} />
      ))}
    </HStack>
  );

  // Цей рядок система завжди пише своїм шрифтом.
  if (env.widgetFamily === 'accessoryInline') return <Text modifiers={[open]}>{props.short}</Text>;

  if (env.widgetFamily === 'accessoryCircular')
    return (
      <Gauge
        value={props.share}
        currentValueLabel={
          props.number ? (
            <Text modifiers={[font({ family: 'DelaGothicOne-Regular', size: 20 }), dynamicTypeSize('large'), lineLimit(1), minimumScaleFactor(0.5)]}>{props.number}</Text>
          ) : (
            <Image systemName="arrow.clockwise" />
          )
        }
        modifiers={[gaugeStyle('circularCapacity'), accessibilityElement('ignore'), spoken, open]}
      />
    );

  if (env.widgetFamily === 'accessoryRectangular')
    return (
      <VStack alignment="leading" spacing={3} modifiers={[frame({ maxWidth: Infinity, alignment: 'leading' }), accessibilityElement('ignore'), spoken, open]}>
        {props.number ? (
          <HStack alignment="lastTextBaseline" spacing={5}>
            {digits(26)}
            <Text modifiers={[strong(17), ...fit]}>{props.unit}</Text>
          </HStack>
        ) : (
          <Text modifiers={[strong(15), ...fit]}>{props.headline}</Text>
        )}
        <Text modifiers={[text(14), foregroundStyle(sub), ...fit]}>{props.name ? `${props.name}: ${props.lock}` : props.lock}</Text>
        {props.bars ? bars(8) : null}
      </VStack>
    );

  const answer = props.number ? (
    <VStack alignment="leading" spacing={0}>
      {props.name ? <Text modifiers={[strong(14), foregroundStyle(ink), ...fit]}>{props.name}</Text> : null}
      <Text modifiers={[text(14), foregroundStyle(props.name ? sub : ink), ...fit, padding({ bottom: 8 })]}>{props.headline}</Text>
      {digits(props.name ? 58 : 68)}
      <Text modifiers={[strong(15), foregroundStyle(ink), ...fit, padding({ top: 6 })]}>{props.line}</Text>
    </VStack>
  ) : (
    <VStack alignment="leading" spacing={4}>
      <Text modifiers={[strong(19), foregroundStyle(ink), lineLimit(3), minimumScaleFactor(0.75), dynamicTypeSize({ max: 'xLarge' })]}>{props.headline}</Text>
      <Text modifiers={[text(14), foregroundStyle(sub), ...fit]}>{props.line}</Text>
    </VStack>
  );

  // До iOS 17 система не дає ні полів, ні тла контейнера, тож малюємо їх самі.
  const shell = env.widgetContentMargins
    ? [frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'leading' }), containerBackground(tone.bg, 'widget')]
    : [padding({ all: 16 }), frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'leading' }), background(tone.bg)];

  if (env.widgetFamily === 'systemMedium' && props.bars)
    return (
      <HStack alignment="top" spacing={20} modifiers={[...shell, accessibilityElement('combine'), open]}>
        <VStack alignment="leading" spacing={0} modifiers={[frame({ maxWidth: Infinity, alignment: 'leading' }), accessibilityElement('ignore'), spoken]}>
          {answer}
          <Spacer minLength={0} />
        </VStack>
        <VStack alignment="leading" spacing={0} modifiers={[frame({ maxWidth: Infinity, alignment: 'leading' })]}>
          {bars(40)}
          <Text modifiers={[text(13), foregroundStyle(sub), ...fit, padding({ top: 6 })]}>{props.used}</Text>
          <Spacer minLength={4} />
          {props.next ? <Text modifiers={[strong(15), foregroundStyle(ink), ...fit]}>{props.next.title}</Text> : null}
          {props.next ? <Text modifiers={[text(13), foregroundStyle(sub), ...fit]}>{props.next.line}</Text> : null}
        </VStack>
      </HStack>
    );

  return (
    <VStack alignment="leading" spacing={0} modifiers={[...shell, accessibilityElement('ignore'), spoken, open]}>
      {answer}
      <Spacer minLength={4} />
      {props.bars ? bars(16) : null}
    </VStack>
  );
};

/** Поки даних немає, віджет показує лише запрошення. */
export const invitation: DaysWidgetProps = { ...EMPTY, tones: tonesOf('neutral') };

export const daysWidget = createWidget<DaysWidgetProps>('DaysWidget', Days, invitation);
