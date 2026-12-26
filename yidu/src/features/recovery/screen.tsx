import { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/button';
import { T } from '@/components/text';
import { askConfirm } from '@/state/overlay';
import { useStore } from '@/state/store';
import { useLayout, useTheme } from '@/theme';

/** Дані є, але прочитати їх не вийшло. Порожній застосунок налякав би, а перший же запис їх затер би. */
export function RecoveryScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { gutter } = useLayout();
  const [busy, setBusy] = useState(false);
  const [again, setAgain] = useState(false);

  useEffect(() => {
    // Телефон щойно розблокували: тепер сховище, найімовірніше, відкрите.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void useStore.persist.rehydrate();
    });
    return () => subscription.remove();
  }, []);

  const read = async () => {
    setBusy(true);
    await useStore.persist.rehydrate();
    setBusy(false);
    setAgain(true);
  };

  return (
    <View role="main" style={{ flex: 1, backgroundColor: theme.paper, paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 24), paddingHorizontal: gutter + 4 }}>
      <View style={{ flex: 1, width: '100%', maxWidth: 480, marginHorizontal: 'auto', justifyContent: 'center', gap: 24 }}>
        <View style={{ gap: 12 }}>
          <T v="title">Не вдалося прочитати твої дані</T>
          <T color={theme.sub} accessibilityLiveRegion="polite">
            {again
              ? 'Знову не вийшло. Перезапусти телефон і відкрий Їду ще раз. Дані й далі лишаються на цьому пристрої.'
              : 'Вони лишились на цьому пристрої, і застосунок їх не чіпає. Зазвичай допомагає спробувати ще раз.'}
          </T>
        </View>
        <View style={{ gap: 8 }}>
          <Button label="Спробувати ще раз" disabled={busy} onPress={() => void read()} />
          <Button
            kind="plain"
            label="Почати заново"
            onPress={() =>
              askConfirm({
                title: 'Стерти дані й почати заново?',
                message: 'Люди, поїздки і списки на цьому пристрої зникнуть. Якщо є копія, її можна відновити в налаштуваннях.',
                action: 'Стерти дані',
                onConfirm: () => useStore.getState().reset(),
              })
            }
          />
        </View>
      </View>
    </View>
  );
}
