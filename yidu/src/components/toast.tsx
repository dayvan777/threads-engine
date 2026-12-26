import { useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated from 'react-native-reanimated';
import { useOverlay } from '@/state/overlay';
import { radius, useTheme } from '@/theme';
import { rise, sink } from '@/theme/motion';
import { Above } from './above';
import { Press } from './press';
import { T } from './text';

/** Коротке підтвердження з можливістю повернути все назад. */
export function ToastHost() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useOverlay((s) => s.toast);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => useOverlay.setState({ toast: null }), toast.undo ? 6000 : 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  if (!toast) return null;
  return (
    <Above>
      <Animated.View
        key={toast.id}
        entering={rise}
        exiting={sink}
        accessibilityLiveRegion="polite"
        role="status"
        style={{
          position: 'absolute',
          left: 16,
          right: 16,
          bottom: insets.bottom + 88,
          maxWidth: 480,
          marginHorizontal: 'auto',
          minHeight: 52,
          paddingLeft: 20,
          paddingRight: 8,
          borderRadius: radius.xl,
          borderCurve: 'continuous',
          backgroundColor: theme.ink,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <T v="small" color={theme.card} style={{ flex: 1, paddingVertical: 14 }}>
          {toast.text}
        </T>
        {toast.undo && (
          <Press
            onPress={() => {
              toast.undo?.();
              useOverlay.setState({ toast: null });
            }}
            accessibilityLabel="Скасувати дію"
            style={{ minHeight: 44, paddingHorizontal: 14, justifyContent: 'center' }}
          >
            <T v="smallStrong" color={theme.card} style={{ textDecorationLine: 'underline' }}>
              Скасувати
            </T>
          </Press>
        )}
      </Animated.View>
    </Above>
  );
}
