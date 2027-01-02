import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brow } from '@/components/brow';
import { Button, IconButton } from '@/components/button';
import { Says } from '@/components/says';
import { leave } from '@/components/sheet';
import { T } from '@/components/text';
import { Weave } from '@/components/weave';
import { crossing } from '@/data/crossings';
import { useLayout, useTheme } from '@/theme';
import { CrossingDetail } from './detail';

/** Патерн: деталі. Один пункт пропуску: скільки чекати, коли їхати, що там поруч. */
export function CrossingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { gutter } = useLayout();
  const place = crossing(id);
  return (
    <View style={{ flex: 1, backgroundColor: theme.paper }}>
      <Weave />
      <ScrollView
        role="main"
        style={{ flex: 1 }}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 48, paddingHorizontal: gutter }}
      >
        <View style={{ width: '100%', maxWidth: 640, marginHorizontal: 'auto', gap: 16 }}>
          {place ? (
            <CrossingDetail place={place} onBack={leave} onOpen={(c) => router.push(`/crossing/${c.id}`)} />
          ) : (
            <View style={{ gap: 16 }}>
              <IconButton icon="arrow-left" label="Назад" size={48} onPress={leave} />
              <T v="title">Такого пункту немає</T>
              <Says mood="worry">Можливо, посилання застаріло. Усі пункти є на екрані «Кордон».</Says>
              <Button label="Показати всі пункти" onPress={() => router.replace('/border')} />
            </View>
          )}
        </View>
      </ScrollView>
      <Brow />
    </View>
  );
}
