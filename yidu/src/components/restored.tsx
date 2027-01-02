import { View } from 'react-native';
import { HIT, radius, useTheme } from '@/theme';
import { Press } from './press';
import { T } from './text';

/** Форма відкрилась із тим, що людина ввела минулого разу. Один дотик це прибирає. */
export function Restored({ onClear }: { onClear: () => void }) {
  const theme = useTheme();
  return (
    <View
      role="status"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        minHeight: HIT,
        paddingLeft: 16,
        borderRadius: radius.l,
        borderCurve: 'continuous',
        backgroundColor: theme.fill,
      }}
    >
      <T v="small" style={{ flex: 1, paddingVertical: 12 }}>
        Це з минулого разу, ще не збережено
      </T>
      <Press
        onPress={onClear}
        accessibilityLabel="Почати заново"
        style={{ minHeight: HIT, paddingHorizontal: 16, justifyContent: 'center' }}
      >
        <T v="smallStrong" style={{ textDecorationLine: 'underline' }}>
          Почати заново
        </T>
      </Press>
    </View>
  );
}
