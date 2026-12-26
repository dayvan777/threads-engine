import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { View } from 'react-native';
import { TabBar } from '@/components/tab-bar';
import { TABS } from '@/components/tabs';

export default function TabsLayout() {
  return (
    <Tabs style={{ flex: 1 }}>
      <TabBar>
        <TabSlot style={{ flex: 1 }} />
      </TabBar>
      <TabList asChild>
        <View style={{ display: 'none' }}>
          {TABS.map((tab) => (
            <TabTrigger key={tab.name} name={tab.name} href={tab.href} />
          ))}
        </View>
      </TabList>
    </Tabs>
  );
}
