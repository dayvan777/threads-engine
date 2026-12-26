import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { T } from '@/components/text';
import { askConfirm } from '@/state/overlay';
import { useStore } from '@/state/store';

/** Приклад завжди підписаний, і з нього завжди є вихід. */
export function DemoCard() {
  const names = useStore((s) => s.travelers).map((t) => t.name).join(', ');
  return (
    <Card style={{ gap: 16 }}>
      <T v="h2">Зараз тут приклад</T>
      <T>{`${names}: вигадані люди. Їхні поїздки й черги на кордоні теж вигадані.`}</T>
      <Button
        label="Почати зі своїми даними"
        onPress={() =>
          askConfirm({
            title: 'Прибрати приклад?',
            message: 'Вигадані люди й поїздки зникнуть. Далі два короткі питання про тебе.',
            action: 'Прибрати приклад',
            onConfirm: () => useStore.getState().reset(),
          })
        }
      />
    </Card>
  );
}
