import { View } from 'react-native';
import { Dash } from '@/components/dash';
import { T } from '@/components/text';
import { SPOOL, type Spool } from '@/components/token';
import { useTheme } from '@/theme';

const SIZE = 44;
const THICK = 4;
const SPOOLS: Spool[] = ['blue', 'yellow', 'red', 'green'];

/** Кроки номерними клаптиками, з'єднаними однією ниткою. */
export function Steps({ children }: { children: string[] }) {
  const theme = useTheme();
  return (
    <View role="list">
      {children.map((text, i) => {
        const spool = SPOOLS[i % SPOOLS.length];
        const { face, edge, ink } = SPOOL[spool];
        const last = i === children.length - 1;
        return (
          <View
            key={text}
            role="listitem"
            accessible
            accessibilityLabel={`Крок ${i + 1}. ${text}`}
            style={{ flexDirection: 'row', gap: 16 }}
          >
            <View style={{ width: SIZE }}>
              <View
                style={{
                  width: SIZE,
                  height: SIZE,
                  borderRadius: 13,
                  borderCurve: 'continuous',
                  backgroundColor: face,
                  boxShadow: `0px ${THICK}px 0px ${edge}`,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <T v="num" color={ink} maxFontSizeMultiplier={1}>
                  {i + 1}
                </T>
              </View>
              {!last && (
                <Dash
                  upright
                  color={theme.faint}
                  width={2}
                  dash={[6, 5]}
                  style={{ position: 'absolute', left: SIZE / 2 - 1, top: SIZE + THICK + 4, bottom: 4 }}
                />
              )}
            </View>
            <T style={{ flex: 1, minHeight: last ? 0 : SIZE + 36, paddingTop: 10, paddingBottom: last ? 0 : 24 }}>{text}</T>
          </View>
        );
      })}
    </View>
  );
}
