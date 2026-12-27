import { activityBackgroundTint } from '@expo/ui/swift-ui/modifiers';
import { createLiveActivity, type LiveActivityEnvironment } from 'expo-widgets';
import type { QueueProps } from '../domain/widget';
import { whole } from './layout';
import type { painter, Tables } from './place';
import type { Draw } from './swiftui';

/** Таймер черги: заблокований екран, Dynamic Island, Apple Watch. Час і стібки веде сама система. */
const Queue = (props: QueueProps, env: LiveActivityEnvironment) => {
  'widget';
  const draw = '@draw' as unknown as typeof Draw;
  const { queue } = ('@painter' as unknown as typeof painter)('@tables' as unknown as Tables);
  // Коли черга переходить годину чи три, система сама позначає дані застарілими: так міняється колір.
  const scenes = queue(props, { dark: env.colorScheme === 'dark', stale: env.isStale === true });
  return {
    banner: draw(scenes.banner, [activityBackgroundTint(scenes.banner.sky)]),
    bannerSmall: draw(scenes.watch, [activityBackgroundTint(scenes.watch.sky)]),
    compactLeading: draw(scenes.lead),
    compactTrailing: draw(scenes.trail),
    minimal: draw(scenes.lead),
    expandedLeading: draw(scenes.leading),
    expandedTrailing: draw(scenes.trailing),
    expandedBottom: draw(scenes.bottom),
  };
};

export const queueTimer = createLiveActivity<QueueProps>('QueueTimer', whole(Queue));
