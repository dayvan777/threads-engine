import { NativeTabs } from 'expo-router/native-tabs';
import { TABS } from '@/components/tabs';
import { QueueBar } from '@/features/border/queue-bar';
import { useStore } from '@/state/store';
import { FONT, useTheme } from '@/theme';

/** Системна панель вкладок: Liquid Glass на iOS 26, бокова панель на iPad. */
export default function TabsLayout() {
  const theme = useTheme();
  const queue = useStore((s) => s.queue);
  return (
    <NativeTabs
      tintColor={theme.ink}
      iconColor={{ selected: theme.ink }}
      labelStyle={{ default: { fontFamily: FONT.strong }, selected: { fontFamily: FONT.strong, color: theme.ink } }}
      minimizeBehavior="onScrollDown"
      sidebarAdaptable
    >
      {TABS.map((tab) => (
        // Екрани самі відступають від країв: колір відповіді має сягати статус-бару.
        <NativeTabs.Trigger key={tab.name} name={tab.name} disableAutomaticContentInsets={process.env.EXPO_OS === 'ios'}>
          <NativeTabs.Trigger.Label>{tab.label}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf={tab.sf} />
        </NativeTabs.Trigger>
      ))}
      {queue && (
        <NativeTabs.BottomAccessory>
          <QueueBar />
        </NativeTabs.BottomAccessory>
      )}
    </NativeTabs>
  );
}
