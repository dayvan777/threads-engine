import { View } from 'react-native';
import { Button } from '@/components/button';
import { Says } from '@/components/says';
import { askConfirm } from '@/state/overlay';
import { useStore } from '@/state/store';

/** Приклад завжди підписаний, і з нього завжди є вихід. */
export function DemoCard() {
  const names = useStore((s) => s.travelers)
    .map((t) => t.name)
    .join(', ');
  return (
    <View style={{ gap: 16 }}>
      <Says>{`Зараз тут приклад. ${names}: вигадані люди, і поїздки та черги в них теж вигадані.`}</Says>
      <Button
        label="Почати зі своїми даними"
        onPress={() =>
          askConfirm({
            title: 'Прибрати приклад?',
            message: 'Вигадані люди й поїздки зникнуть. Далі коротке знайомство, і рахунок буде вже твій.',
            action: 'Прибрати приклад',
            onConfirm: () => useStore.getState().reset(),
          })
        }
      />
    </View>
  );
}
