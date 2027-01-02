import { View } from 'react-native';
import { type CardLook, clothGround, weather } from '@/art/cards';
import { crossPath } from '@/art/rushnyk';
import { sewButton } from '@/art/scene';
import { type Art, at } from '@/art/shape';
import { Picture } from '@/components/art';
import { Icon } from '@/components/icon';
import { Press } from '@/components/press';
import type { Style } from '@/data/embroidery';
import { radius, useTheme } from '@/theme';

/** Вигляди з «Плюса». Їх можна приміряти, а зберегти картинку вже ні. */
export const PLUS_LOOKS: readonly CardLook[] = ['snow', 'dusk'];

const NAMES: Record<CardLook, string> = { sky: 'Небо', cloth: 'Полотно', night: 'Ніч', snow: 'Зима', dusk: 'Вечір' };
const ORDER: readonly CardLook[] = ['sky', 'cloth', 'night', 'snow', 'dusk'];
const SIZE = 48;

/** Маленький зразок: шматок неба з пагорбом або полотно з хрестиками. */
function sample(look: CardLook, style: Style): Art[] {
  if (look === 'cloth') {
    const star = ['..#..#..', '.######.', '##.##.##', '.##..##.', '.##..##.', '##.##.##', '.######.', '..#..#..'];
    return [
      { d: 'M0 0H48V48H0Z', fill: clothGround(style).bg },
      { d: crossPath(star, '#', 4, 8, 8), stroke: clothGround(style).thread, width: 1.7 },
    ];
  }
  const { ground, scene } = weather(look, 'go');
  return [
    { d: 'M0 0H48V48H0Z', fill: ground.bg },
    at(33, 17, sewButton(8, { face: scene.sun, edge: scene.sunEdge })),
    { d: 'M-2 32C10 22 24 26 50 34V50H-2Z', fill: scene.mid },
    { d: 'M-2 40C14 32 30 42 50 38V50H-2Z', fill: scene.near },
  ];
}

export function Looks({
  value,
  plus,
  style,
  onChange,
}: {
  value: CardLook;
  plus: boolean;
  style: Style;
  onChange: (look: CardLook) => void;
}) {
  const theme = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel="Вигляд"
      style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between' }}
    >
      {ORDER.map((look) => {
        const on = look === value;
        const locked = !plus && PLUS_LOOKS.includes(look);
        return (
          <View key={look} style={{ padding: 3, borderRadius: radius.full, borderWidth: 3, borderColor: on ? theme.ink : 'transparent' }}>
            <Press
              feel="tick"
              onPress={() => onChange(look)}
              accessibilityRole="radio"
              aria-checked={on}
              accessibilityLabel={locked ? `${NAMES[look]}, у складі «Їду Плюс»` : NAMES[look]}
              tip={NAMES[look]}
              patch={{ face: theme.card, edge: theme.edge, seam: theme.line, radius: radius.full, thick: 3, plain: true }}
              face={{ width: SIZE, height: SIZE, overflow: 'hidden' }}
            >
              <Picture art={sample(look, style)} box={{ x: 0, y: 0, width: 48, height: 48 }} width={SIZE} />
            </Press>
            {locked && (
              <View
                style={{
                  position: 'absolute',
                  right: -2,
                  bottom: -2,
                  width: 24,
                  height: 24,
                  borderRadius: 12,
                  backgroundColor: theme.patch.yellow.face,
                  alignItems: 'center',
                  justifyContent: 'center',
                  pointerEvents: 'none',
                }}
              >
                <Icon name="lock-simple-fill" size={14} color={theme.patch.yellow.ink} />
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}
