import { useEffect } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useOverlay } from '@/state/overlay';
import { radius, useTheme } from '@/theme';
import { rise, sink } from '@/theme/motion';
import { Above } from './above';
import { STITCHED } from './card';
import { useBarHeight } from './page';
import { Press } from './press';
import { Peek } from './says';
import { T } from './text';

/** Коротке підтвердження з можливістю повернути все назад. */
export function ToastHost() {
  const theme = useTheme();
  const bottom = useBarHeight() + 12;
  const { navy } = theme.patch;
  const toast = useOverlay((s) => s.toast);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => useOverlay.setState({ toast: null }), toast.act ? 6000 : 3500);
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
        style={{ position: 'absolute', left: 12, right: 12, bottom, maxWidth: 480, marginHorizontal: 'auto', paddingLeft: 58 }}
      >
        {/* Повідомляє Клек: визирає зліва, з його дзьоба і хмаринка. */}
        <View style={{ position: 'absolute', left: 0, bottom: 0 }}>
          <Peek size={72} mood="talk" cheer={toast.id} />
        </View>
        <View
          style={{
            minHeight: 56,
            paddingLeft: 18,
            paddingRight: toast.act ? 6 : 18,
            borderRadius: radius.l,
            borderBottomLeftRadius: 4,
            borderCurve: 'continuous',
            backgroundColor: navy.face,
            boxShadow: `0px 4px 0px ${navy.edge}, ${theme.shadow}`,
            marginBottom: 4,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <T v="smallStrong" color={navy.ink} style={{ flex: 1, paddingVertical: 14 }}>
            {toast.text}
          </T>
          {toast.act && (
            <Press
              onPress={() => {
                toast.act?.run();
                useOverlay.setState({ toast: null });
              }}
              accessibilityLabel={toast.act.spoken ?? toast.act.label}
              style={{ minHeight: 44, paddingHorizontal: 14, justifyContent: 'center' }}
            >
              <T v="smallStrong" color={navy.ink} style={STITCHED}>
                {toast.act.label}
              </T>
            </Press>
          )}
        </View>
      </Animated.View>
    </Above>
  );
}
