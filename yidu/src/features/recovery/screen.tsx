import { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LAND } from '@/art/scene';
import { Button } from '@/components/button';
import { Scene, Zigzag } from '@/components/scene';
import { Stork, storkSize } from '@/components/stork';
import { T } from '@/components/text';
import { Weave } from '@/components/weave';
import { eraseAll } from '@/state/erase';
import { askConfirm } from '@/state/overlay';
import { useStore } from '@/state/store';
import { useLayout, useTheme } from '@/theme';

/** Дані є, але прочитати їх не вийшло. Порожній застосунок налякав би, а перший же запис їх затер би. */
export function RecoveryScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { gutter, width, low } = useLayout();
  const land = low ? 170 : 300;
  const klek = low ? 110 : 168;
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
    <View role="main" style={{ flex: 1, backgroundColor: theme.paper }}>
      <Weave />
      <View style={{ backgroundColor: theme.field.warn.bg, paddingTop: insets.top }}>
        <View style={{ height: land }}>
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: LAND }}>
            <Scene colors={theme.scene.warn} width={width} bare />
          </View>
          <View style={{ position: 'absolute', left: gutter + 12, bottom: storkSize(klek).ground - storkSize(klek).height + 4 }}>
            <Stork size={klek} mood="worry" />
          </View>
        </View>
      </View>
      <Zigzag color={theme.scene.warn.near} width={width} />
      <View
        style={{
          flex: 1,
          width: '100%',
          maxWidth: 520,
          marginHorizontal: 'auto',
          paddingHorizontal: gutter + 4,
          paddingTop: 24,
          paddingBottom: Math.max(insets.bottom, 24),
          justifyContent: 'space-between',
          gap: 24,
        }}
      >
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
                onConfirm: () => void eraseAll(),
              })
            }
          />
        </View>
      </View>
    </View>
  );
}
