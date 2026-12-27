import { View } from 'react-native';
import { AppIcon } from '@/components/app-icon';
import { useCloth } from '@/components/card';
import { T } from '@/components/text';
import { useWorn } from '@/state/app-icon';
import { radius, useTheme } from '@/theme';

/** Як виглядатиме сповіщення на екрані блокування. Завжди підписане як приклад. */
export function Notice({ title, text }: { title: string; text: string }) {
  const theme = useTheme();
  const cloth = useCloth();
  const { kind, style } = useWorn();
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Приклад сповіщення. ${title}. ${text}`}
      style={[cloth, { borderRadius: radius.l, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }]}
    >
      <AppIcon size={40} kind={kind} embroidery={style} />
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <T v="smallStrong" style={{ flex: 1 }}>
            {title}
          </T>
          <T v="meta" color={theme.sub}>
            Приклад
          </T>
        </View>
        <T v="small">{text}</T>
      </View>
    </View>
  );
}
