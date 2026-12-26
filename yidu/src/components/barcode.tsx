import { useMemo, useState } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { barcode, type Stay, WINDOW } from '@/domain/schengen';
import type { Day } from '@/lib/dates';

/**
 * 180 рисок, одна риска один день. Високі: був у Шенгені. Прозоріші високі: заплановано.
 * Рухаєш дату вперед, і старі дні виходять за лівий край: це і є правило 90/180.
 */
export function Barcode({
  stays,
  day,
  now,
  color,
  height = 52,
  label,
  testID,
}: {
  stays: readonly Stay[];
  day: Day;
  now: Day;
  color: string;
  height?: number;
  /** Що прочитає VoiceOver. Без підпису це прикраса поруч із текстом, який каже те саме. */
  label?: string;
  testID?: string;
}) {
  const [width, setWidth] = useState(0);
  const { empty, past, planned } = useMemo(() => {
    const code = barcode(stays, day);
    const step = width / WINDOW;
    const bar = Math.max(1, step * 0.62);
    let empty = '';
    let past = '';
    let planned = '';
    code.forEach((used, i) => {
      const x = (i * step + (step - bar) / 2).toFixed(2);
      const top = used ? 0 : height - 10;
      const rect = `M${x} ${top}h${bar.toFixed(2)}V${height}h-${bar.toFixed(2)}z`;
      if (!used) empty += rect;
      else if (day - WINDOW + 1 + i > now) planned += rect;
      else past += rect;
    });
    return { empty, past, planned };
  }, [stays, day, now, width, height]);

  return (
    <View
      testID={testID}
      {...(label ? { accessible: true, accessibilityRole: 'image', accessibilityLabel: label } : { 'aria-hidden': true })}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ height, overflow: 'hidden' }}
    >
      {width > 0 && (
        <Svg width={width} height={height}>
          <Path d={empty} fill={color} opacity={0.32} />
          <Path d={planned} fill={color} opacity={0.55} />
          <Path d={past} fill={color} />
        </Svg>
      )}
    </View>
  );
}
