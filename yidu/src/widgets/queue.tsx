import { Circle, HStack, Image, ProgressView, Rectangle, Spacer, Text, VStack, ZStack } from '@expo/ui/swift-ui';
import {
  accessibilityHidden,
  activityBackgroundTint,
  clipped,
  dynamicTypeSize,
  font,
  foregroundStyle,
  frame,
  labelsHidden,
  lineLimit,
  minimumScaleFactor,
  monospacedDigit,
  multilineTextAlignment,
  padding,
  progressViewStyle,
  scaleEffect,
  tint,
} from '@expo/ui/swift-ui/modifiers';
import { createLiveActivity, type LiveActivityEnvironment } from 'expo-widgets';
import type { QueueProps } from '@/domain/widget';
import type { Verdict } from '@/theme/tokens';
import type { Tones } from './colors';

export type QueueActivityProps = QueueProps & { tones: Record<Verdict, Tones>; island: Record<Verdict, string> };

/** Таймер черги: заблокований екран, Dynamic Island, Apple Watch. Час і лінію веде сама система. */
const Queue = (props: QueueActivityProps, env: LiveActivityEnvironment) => {
  'widget';
  // Коли черга переходить годину чи три, система сама позначає дані застарілими: так міняється колір.
  const level = env.isStale ? props.then : props.level;
  const tone = props.tones[level][env.colorScheme === 'dark' ? 'dark' : 'light'];
  const island = props.island[level];
  const quiet = { type: 'hierarchical', style: 'secondary' } as const;
  const range = { lower: new Date(props.startedAt), upper: new Date(props.startedAt + 12 * 3600 * 1000) };

  // Шрифти застосунку. У ціль віджета їх кладе plugins/with-widget-fonts.js.
  const dela = (size: number) => font({ family: 'DelaGothicOne-Regular', size });
  const text = (size: number) => font({ family: 'DINish-Medium', size });
  const strong = (size: number) => font({ family: 'DINish-Bold', size });
  const fit = [lineLimit(1), minimumScaleFactor(0.7), dynamicTypeSize({ max: 'xLarge' as const })];

  /** Цифри однакової ширини, щоб час не смикався щосекунди. */
  const timer = (face: ReturnType<typeof font>, color: string, side: 'leading' | 'trailing', width?: number) => (
    <Text
      timerInterval={range}
      countsDown={false}
      modifiers={[
        face,
        monospacedDigit(),
        dynamicTypeSize('large'),
        foregroundStyle(color),
        multilineTextAlignment(side),
        lineLimit(1),
        minimumScaleFactor(0.5),
        width ? frame({ width, alignment: side }) : frame({ maxWidth: Infinity, alignment: side }),
      ]}
    />
  );

  const stop = (color: string, hole: string | null) => (
    <ZStack modifiers={[frame({ width: 14, height: 14 })]}>
      <Circle modifiers={[foregroundStyle(color)]} />
      {hole ? <Circle modifiers={[foregroundStyle(hole), frame({ width: 6, height: 6 })]} /> : null}
    </ZStack>
  );
  /** Кордон як відрізок лінії, такий самий, як у застосунку. */
  const route = (color: string, hole: string) => (
    <VStack spacing={4}>
      <HStack spacing={0} modifiers={[accessibilityHidden(true)]}>
        {stop(color, props.endsAt ? null : hole)}
        {props.endsAt ? (
          <ProgressView
            timerInterval={{ lower: new Date(props.startedAt), upper: new Date(props.endsAt) }}
            countsDown={false}
            // Під смугою система пише ще один час: ховаємо його і про всяк випадок обрізаємо.
            modifiers={[progressViewStyle('linear'), labelsHidden(), tint(color), frame({ height: 4, alignment: 'top' }), clipped(), scaleEffect({ x: 1, y: 1.5 })]}
          />
        ) : (
          <Rectangle modifiers={[foregroundStyle(color), frame({ height: 6 })]} />
        )}
        {stop(color, hole)}
      </HStack>
      <HStack spacing={12}>
        <Text modifiers={[strong(15), foregroundStyle(color), ...fit]}>{props.from}</Text>
        <Spacer minLength={0} />
        <Text modifiers={[strong(15), foregroundStyle(color), ...fit]}>{props.to}</Text>
      </HStack>
    </VStack>
  );
  const symbol = <Image systemName={props.icon} size={15} modifiers={[foregroundStyle(island)]} />;

  return {
    banner: (
      <VStack alignment="leading" spacing={0} modifiers={[padding({ all: 16 }), activityBackgroundTint(tone.bg)]}>
        <HStack spacing={12}>
          <Text modifiers={[text(14), foregroundStyle(tone.sub), ...fit]}>{props.since}</Text>
          <Spacer minLength={0} />
          {props.until ? <Text modifiers={[text(14), foregroundStyle(tone.sub), ...fit]}>{props.until}</Text> : null}
        </HStack>
        {/* У Dela над цифрами й під ними третина розміру порожня, її забирають від'ємні поля. */}
        <HStack spacing={0} modifiers={[padding({ top: -10, bottom: -8, leading: -2 })]}>
          {timer(dela(52), tone.ink, 'leading')}
        </HStack>
        {props.from ? route(tone.ink, tone.bg) : <Text modifiers={[strong(15), foregroundStyle(tone.ink), ...fit]}>{props.place}</Text>}
      </VStack>
    ),
    bannerSmall: (
      <VStack alignment="leading" spacing={0} modifiers={[padding({ all: 8 }), activityBackgroundTint(tone.bg)]}>
        <Text modifiers={[strong(14), foregroundStyle(tone.sub), ...fit]}>{props.place}</Text>
        {timer(dela(28), tone.ink, 'leading')}
      </VStack>
    ),
    compactLeading: symbol,
    compactTrailing: timer(strong(15), island, 'trailing', 54),
    minimal: symbol,
    expandedLeading: (
      <VStack alignment="leading" spacing={0} modifiers={[padding({ leading: 4 })]}>
        <Text modifiers={[text(14), foregroundStyle(quiet), ...fit]}>{props.since}</Text>
        {props.until ? <Text modifiers={[text(14), foregroundStyle(quiet), ...fit]}>{props.until}</Text> : null}
      </VStack>
    ),
    expandedTrailing: timer(dela(30), island, 'trailing', 150),
    expandedBottom: props.from ? (
      <VStack modifiers={[padding({ horizontal: 4, top: 6 })]}>{route(island, '#000000')}</VStack>
    ) : (
      <Text modifiers={[strong(15), foregroundStyle(island), ...fit]}>{props.place}</Text>
    ),
  };
};

export const queueTimer = createLiveActivity<QueueActivityProps>('QueueTimer', Queue);
