import { memo } from 'react';
import Svg, { Ellipse, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { country, type CountryCode } from '@/data/countries';
import type { Transport } from '@/domain/travel';
import type { Day } from '@/lib/dates';
import { seeded } from '@/lib/seeded';
import { FONT, useTheme } from '@/theme';
import { ICONS } from './icon-paths';
import { TRANSPORT } from './pickers';
import { type Shape, SHAPES, STAMP, stampDates, stampLayout } from './stamp-layout';

const { width: W, height: H } = STAMP;

function Frame({
  shape,
  inset,
  color,
  dash,
  fill,
  width,
}: {
  shape: Shape;
  inset: number;
  color: string;
  dash?: string;
  fill?: string;
  width: number;
}) {
  const common = { stroke: color, strokeWidth: width, strokeDasharray: dash, fill: fill ?? 'none' };
  const [x, y, w, h] = [inset, inset, W - inset * 2, H - inset * 2];
  if (shape === 'oval') return <Ellipse cx={W / 2} cy={H / 2} rx={w / 2} ry={h / 2} {...common} />;
  if (shape === 'rect') return <Rect x={x} y={y} width={w} height={h} rx={14 - inset / 2} {...common} />;
  if (shape === 'octagon') {
    const c = 22;
    return (
      <Path
        d={`M${x + c} ${y}H${x + w - c}L${x + w} ${y + c}V${y + h - c}L${x + w - c} ${y + h}H${x + c}L${x} ${y + h - c}V${y + c}z`}
        strokeLinejoin="round"
        {...common}
      />
    );
  }
  const r = 11 - inset / 3;
  const m = H / 2;
  return (
    <Path
      d={`M${x + 8} ${y}H${x + w - 8}Q${x + w} ${y} ${x + w} ${y + 8}V${m - r}A${r} ${r} 0 0 0 ${x + w} ${m + r}V${y + h - 8}Q${x + w} ${y + h} ${x + w - 8} ${y + h}H${x + 8}Q${x} ${y + h} ${x} ${y + h - 8}V${m + r}A${r} ${r} 0 0 0 ${x} ${m - r}V${y + 8}Q${x} ${y} ${x + 8} ${y}z`}
      {...common}
    />
  );
}

type Props = {
  /** Від цього залежать форма і нахил. */
  seed: string;
  code: CountryCode;
  start: Day;
  /** null: людина ще там. */
  end: Day | null;
  /** Скільки днів у цій поїздці. */
  count: number;
  transport?: Transport;
  /** past: уже було, now: триває, plan: заплановано. */
  state: 'past' | 'now' | 'plan';
  width?: number;
  /** Нахил вимикається, коли штамп стоїть сам. */
  straight?: boolean;
  /** Колір під штампом: ним намальовані непрофарбовані крапки. */
  under?: string;
};

/**
 * Власний штамп застосунку: головне на ньому скільки днів, а не дата.
 * Навмисно не схожий на справжні прикордонні: без зірок ЄС, без кодів пунктів і номерів.
 */
export const Stamp = memo(function Stamp({ seed, code, start, end, count, transport, state, width = 168, straight, under }: Props) {
  const theme = useTheme();
  const random = seeded(seed);
  const s = stampLayout(country(code).name, count, SHAPES[Math.floor(random() * SHAPES.length)], stampDates(start, end));
  const tilt = straight ? 0 : (random() - 0.5) * 11;
  const now = state === 'now';
  const plan = state === 'plan';
  const color = now ? theme.card : theme.ink;
  // Непрофарбовані крапки лише на рамці: напис має читатись.
  const specks = Array.from({ length: plan ? 0 : 60 }, () => {
    const r = 0.6 + random() * 1.4;
    const [x, y] = [random() * W, random() * H];
    if (x > 14 && x < W - 14 && y > 18 && y < H - 14) return '';
    return `M${x.toFixed(1)} ${y.toFixed(1)}m-${r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 -${2 * r} 0`;
  }).join('');
  const text = { fill: color, textAnchor: 'middle' as const, x: W / 2 };

  return (
    <Svg
      width={width}
      height={(width * H) / W}
      viewBox={`-6 -6 ${W + 12} ${H + 12}`}
      style={{ transform: [{ rotate: `${tilt.toFixed(1)}deg` }], opacity: plan ? 0.62 : 1 }}
    >
      <Frame shape={s.shape} inset={1.5} color={theme.ink} width={3} dash={plan ? '7 6' : undefined} fill={now ? theme.ink : undefined} />
      {!plan && <Frame shape={s.shape} inset={7} color={color} width={1} />}
      <SvgText {...text} y={s.name.y} fontFamily={FONT.strong} fontSize={s.name.size} letterSpacing={s.name.track}>
        {s.name.text}
      </SvgText>
      <SvgText {...text} y={s.number.y} fontFamily={FONT.display} fontSize={s.number.size} letterSpacing={-0.03 * s.number.size}>
        {s.number.text}
      </SvgText>
      <SvgText fill={color} x={s.unit.x} y={s.number.y} fontFamily={FONT.strong} fontSize={s.unit.size}>
        {s.unit.text}
      </SvgText>
      {transport && (
        <G transform={`translate(${s.icon} ${s.number.y - 15}) scale(0.0625)`}>
          <Path d={ICONS[TRANSPORT[transport].icon]} fill={color} />
        </G>
      )}
      <SvgText {...text} y={s.dates.y} fontFamily={FONT.strong} fontSize={s.dates.size} letterSpacing={s.dates.track}>
        {s.dates.text}
      </SvgText>
      {!plan && <Path d={specks} fill={under ?? theme.card} />}
    </Svg>
  );
});
