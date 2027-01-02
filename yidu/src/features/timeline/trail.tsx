import { useMemo } from 'react';
import { View } from 'react-native';
import type { Art } from '@/art/shape';
import { Picture } from '@/components/art';
import { CountryPatch } from '@/components/land';
import type { CountryCode } from '@/data/countries';

// Синіх нашивок тут немає: на синьому небі вони губляться.
const MET: CountryCode[] = ['PL', 'AT', 'IT', 'ES', 'HR', 'NL', 'HU'];

/** Слід на мапі: нитка йде від країни до країни. */
export function Trail({ width, ink, size }: { width: number; ink: string; size: number }) {
  const step = size * 1.7;
  const count = Math.max(3, Math.min(MET.length, Math.floor((width - 12) / step)));
  const from = (width - (count - 1) * step) / 2;
  const rise = size * 0.4;
  const height = size * 1.05 + rise;
  const spots = useMemo(
    () => Array.from({ length: count }, (_, i) => ({ x: from + i * step, y: size * 0.52 + (i % 2 ? rise : 0) })),
    [count, from, step, size, rise],
  );
  const thread = useMemo<Art[]>(() => {
    const ends = [{ x: from - step, y: size * 0.52 + rise }, ...spots, { x: from + count * step, y: size * 0.52 + (count % 2 ? rise : 0) }];
    const turns = ends.slice(1).map((b, i) => `C${ends[i].x + step / 2} ${ends[i].y} ${b.x - step / 2} ${b.y} ${b.x} ${b.y}`);
    return [{ d: `M${ends[0].x} ${ends[0].y}${turns.join('')}`, stroke: ink, width: 3, dash: [9, 8], opacity: 0.8 }];
  }, [spots, from, step, size, rise, count, ink]);
  return (
    <View aria-hidden style={{ height }}>
      <Picture art={thread} box={{ x: 0, y: 0, width, height }} width={width} style={{ position: 'absolute', left: 0, top: 0 }} />
      {spots.map(({ x, y }, i) => (
        <View key={MET[i]} style={{ position: 'absolute', left: x - size / 2, top: y - size * 0.52 }}>
          <CountryPatch code={MET[i]} size={size} />
        </View>
      ))}
    </View>
  );
}
