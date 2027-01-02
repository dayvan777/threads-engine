import { HStack, ProgressView, Rectangle, RoundedRectangle, Text, VStack, ZStack } from '@expo/ui/swift-ui';
import {
  accessibilityElement,
  accessibilityHidden,
  accessibilityLabel,
  clipped,
  clipShape,
  dynamicTypeSize,
  fixedSize,
  font,
  foregroundStyle,
  frame,
  labelsHidden,
  lineLimit,
  minimumScaleFactor,
  monospacedDigit,
  multilineTextAlignment,
  offset,
  opacity,
  padding,
  progressViewStyle,
  strokeBorder,
  tint,
  type ViewModifier,
} from '@expo/ui/swift-ui/modifiers';
import type { ReactNode } from 'react';
import type { Cell, Layer, Scene } from './place';

/**
 * Малює розкладку з place.ts засобами SwiftUI. Нічого не рахує: де що стоїть, вирішує place.ts.
 * Текст функції вшивається у кожен віджет (layout.ts), тому, крім @expo/ui, ззовні тут брати нічого не можна.
 *
 * Свого розміру віджет не знає, тож кожен шар прив'язаний до кута: рамка на все поле тримає в потрібному куті
 * порожню точку, точку зсунуто, і від неї йде малюнок.
 */
export const Draw = (scene: Scene, modifiers: ViewModifier[] = [], under: ReactNode = null) => {
  'widget';
  const corner = (ax: number, ay: number) =>
    (['topLeading', 'top', 'topTrailing', 'leading', 'center', 'trailing', 'bottomLeading', 'bottom', 'bottomTrailing'] as const)[
      ay * 6 + ax * 2
    ];
  const whole = { maxWidth: Infinity, maxHeight: Infinity };
  const paint = (l: { fill: string; opacity?: number }) => [
    foregroundStyle(l.fill === 'primary' ? { type: 'hierarchical', style: 'primary' } : l.fill),
    ...(l.opacity === undefined ? [] : [opacity(l.opacity)]),
  ];
  const stand = (l: Layer, x: number, y: number) => [offset({ x, y }), frame({ ...whole, alignment: corner(l.ax, l.ay) })];
  /** Клаптик і смуга: відома сторона має розмір, невідома тягнеться до полів. */
  const stretch = (l: Layer, { w, h, right = 0, bottom = 0 }: { w?: number; h?: number; right?: number; bottom?: number }) => [
    ...(w === undefined && h === undefined ? [] : [frame({ width: w, height: h, alignment: 'top' })]),
    padding({
      leading: w === undefined ? l.x : 0,
      trailing: w === undefined ? right : 0,
      top: h === undefined ? l.y : 0,
      bottom: h === undefined ? bottom : 0,
    }),
    ...stand(l, w === undefined ? 0 : l.x + l.ax * w, h === undefined ? 0 : l.y + l.ay * h),
  ];

  const draw = (l: Layer, i: number) => {
    if (l.kind === 'patch') {
      const look = l.seam
        ? [
            foregroundStyle('#00000000'),
            strokeBorder({
              content: l.fill === 'primary' ? { type: 'hierarchical', style: 'primary' } : l.fill,
              style: { lineWidth: 1.2, dash: [4, 3.4] },
              shape: 'roundedRectangle',
              cornerRadius: l.radius,
            }),
            ...(l.opacity === undefined ? [] : [opacity(l.opacity)]),
          ]
        : paint(l);
      return l.radius ? (
        <RoundedRectangle key={i} cornerRadius={l.radius} modifiers={[...look, ...stretch(l, l)]} />
      ) : (
        <Rectangle key={i} modifiers={[...look, ...stretch(l, l)]} />
      );
    }
    if (l.kind === 'bar')
      // Під смугою система пише ще один час: ховаємо його й обрізаємо все, крім самої смуги.
      return (
        <ProgressView
          key={i}
          timerInterval={{ lower: new Date(l.from), upper: new Date(l.to) }}
          countsDown={false}
          modifiers={[
            progressViewStyle('linear'),
            labelsHidden(),
            tint(l.fill),
            frame({ height: l.h, alignment: 'top' }),
            clipped(),
            ...stretch(l, { right: l.right, h: l.h }),
          ]}
        />
      );

    const letters = [font({ family: l.font, size: l.size }), dynamicTypeSize('large'), lineLimit(1), ...paint(l)];
    const spot = (align: number) => [frame({ width: 0, height: 0, alignment: corner(align, 0) }), ...stand(l, l.x, l.y)];
    if (l.kind === 'sign')
      return (
        <Text key={i} modifiers={[...letters, fixedSize(), ...spot(l.align)]}>
          {l.text}
        </Text>
      );
    const side = l.align ? 'trailing' : 'leading';
    return (
      <Text
        key={i}
        // Час веде сама система, доки таймер живе: щонайбільше вісім годин, тож до десятої не дійде.
        timerInterval={{ lower: new Date(l.from), upper: new Date(l.from + 35_999_000) }}
        countsDown={false}
        modifiers={[
          ...letters,
          monospacedDigit(),
          multilineTextAlignment(side),
          ...(l.last
            ? [fixedSize(), frame({ width: l.w, height: l.size, alignment: 'topTrailing' }), clipped()]
            : [minimumScaleFactor(0.5), frame({ width: l.w, alignment: side })]),
          ...spot(0),
        ]}
      />
    );
  };

  const field = (cell: Cell, i: number) => {
    const face = (
      <ZStack
        key={i}
        modifiers={[
          frame(whole),
          ...(cell.radius ? [clipShape('roundedRectangle', cell.radius)] : [clipped()]),
          ...(cell.edge ? [padding({ bottom: 3 })] : []),
        ]}
      >
        {cell.layers.map(draw)}
      </ZStack>
    );
    if (!cell.edge) return face;
    return (
      <ZStack key={i} modifiers={[frame(whole)]}>
        <RoundedRectangle cornerRadius={cell.radius} modifiers={[foregroundStyle(cell.edge), padding({ top: 3 })]} />
        {face}
      </ZStack>
    );
  };
  const rows = scene.rows.map((row, i) =>
    row.length === 1 ? (
      field(row[0], i)
    ) : (
      <HStack key={i} spacing={scene.gap ?? 0}>
        {row.map(field)}
      </HStack>
    ),
  );
  return (
    <ZStack
      modifiers={[
        scene.w === undefined && scene.h === undefined ? frame(whole) : frame({ width: scene.w, height: scene.h }),
        clipped(),
        ...(scene.said ? [accessibilityElement('ignore'), accessibilityLabel(scene.said)] : [accessibilityHidden(true)]),
        ...modifiers,
      ]}
    >
      {under}
      {scene.sky ? <Rectangle modifiers={[foregroundStyle(scene.sky)]} /> : null}
      {rows.length === 1 && !scene.pad ? (
        rows[0]
      ) : (
        <VStack spacing={scene.gap ?? 0} modifiers={[padding({ all: scene.pad ?? 0 })]}>
          {rows}
        </VStack>
      )}
    </ZStack>
  );
};
