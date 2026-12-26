import { TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import type { ReactNode, Ref } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { QueueBar } from '@/features/border/queue-bar';
import { useStore } from '@/state/store';
import { radius, SIDEBAR, SIDEBAR_FROM, useTheme } from '@/theme';
import { Icon } from './icon';
import { TABS } from './tabs';
import { T } from './text';

/** У вбудованому прев'ю посилання відкрило б чужу адресу, тому там вкладки це кнопки. */
const embedded = process.env.EXPO_PUBLIC_EMBED === '1' ? ({ href: undefined, role: 'button' } as const) : undefined;

/** Навігація вебверсії: панель знизу на телефоні, бокова на великому екрані. */
export function TabBar({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const queue = useStore((s) => s.queue);

  if (width >= SIDEBAR_FROM)
    return (
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: theme.paper }}>
        <View
          role="navigation"
          style={{ width: SIDEBAR, padding: 16, paddingTop: 28, gap: 4, borderRightWidth: 1, borderRightColor: theme.line }}
        >
          <T v="h1" accessibilityRole="text" style={{ paddingHorizontal: 12, paddingBottom: 20 }}>
            Їду
          </T>
          {TABS.map((tab) => (
            <TabTrigger key={tab.name} name={tab.name} asChild>
              <SideItem tab={tab} />
            </TabTrigger>
          ))}
          <View style={{ flex: 1 }} />
          {queue && (
            <View style={{ borderRadius: radius.full, backgroundColor: theme.card, borderWidth: 1, borderColor: theme.line, height: 60 }}>
              <QueueBar />
            </View>
          )}
        </View>
        <View role="main" style={{ flex: 1 }}>
          {children}
        </View>
      </View>
    );

  return (
    <View style={{ flex: 1 }}>
      <View role="main" style={{ flex: 1 }}>
        {children}
      </View>
      <View
        pointerEvents="box-none"
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingBottom: Math.max(insets.bottom, 16), gap: 8, alignItems: 'center' }}
      >
        {queue && (
          <View
            role="region"
            accessibilityLabel="Таймер черги"
            style={{
              width: '100%',
              maxWidth: 440,
              height: 52,
              borderRadius: radius.full,
              backgroundColor: theme.raised,
              borderWidth: 1,
              borderColor: theme.line,
              boxShadow: theme.shadow,
            }}
          >
            <QueueBar />
          </View>
        )}
        <View
          role="navigation"
          style={{
            width: '100%',
            maxWidth: 440,
            flexDirection: 'row',
            padding: 4,
            borderRadius: 32,
            backgroundColor: theme.raised,
            borderWidth: 1,
            borderColor: theme.line,
            boxShadow: theme.shadow,
          }}
        >
          {TABS.map((tab) => (
            <TabTrigger key={tab.name} name={tab.name} asChild>
              <BarItem tab={tab} />
            </TabTrigger>
          ))}
        </View>
      </View>
    </View>
  );
}

type ItemProps = TabTriggerSlotProps & { tab: (typeof TABS)[number] };

function BarItem({ tab, isFocused, ref, ...props }: ItemProps) {
  const theme = useTheme();
  return (
    <Pressable
      {...props}
      {...embedded}
      ref={ref as Ref<never>}
      accessibilityLabel={tab.label}
      aria-current={isFocused ? 'page' : undefined}
      style={{
        flex: 1,
        height: 54,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        backgroundColor: isFocused ? theme.fillStrong : undefined,
      }}
    >
      <Icon name={isFocused ? tab.active : tab.icon} size={22} color={isFocused ? theme.ink : theme.sub} />
      <T v="metaStrong" color={isFocused ? theme.ink : theme.sub} style={{ letterSpacing: 0, lineHeight: 14 }}>
        {tab.label}
      </T>
    </Pressable>
  );
}

function SideItem({ tab, isFocused, ref, ...props }: ItemProps) {
  const theme = useTheme();
  return (
    <Pressable
      {...props}
      {...embedded}
      ref={ref as Ref<never>}
      accessibilityLabel={tab.label}
      aria-current={isFocused ? 'page' : undefined}
      style={{
        height: 48,
        paddingHorizontal: 12,
        borderRadius: radius.l,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: isFocused ? theme.fillStrong : undefined,
      }}
    >
      <Icon name={isFocused ? tab.active : tab.icon} size={22} color={isFocused ? theme.ink : theme.sub} />
      <T v="strong" color={isFocused ? theme.ink : theme.sub}>
        {tab.label}
      </T>
    </Pressable>
  );
}
