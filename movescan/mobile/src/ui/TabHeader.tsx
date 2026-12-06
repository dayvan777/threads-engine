import { Stack } from "expo-router";
import { StyleSheet, Text } from "react-native";
import { space, type } from "~/theme";
import type { HeaderAction, HeaderSearch } from "./header";

/**
 * A tab's native header: the large title and the glass bar buttons (Stack.Toolbar), an optional header search
 * that sits in the bar as a button (iOS 26), and the subtitle as the first line of the content.
 */
export function TabHeader({ title, subtitle, actions = [], search }: {
  title: string;
  subtitle?: string;
  actions?: HeaderAction[];
  /** Grouped buttons share one capsule (the web stand-in draws this; iOS groups adjacent items itself). */
  grouped?: boolean;
  search?: HeaderSearch;
}) {
  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title,
          ...(search
            ? {
                headerSearchBarOptions: {
                  placement: "integratedButton",
                  placeholder: search.placeholder,
                  cancelButtonText: search.cancel,
                  hideWhenScrolling: false,
                  onChangeText: (e) => search.onChange(e.nativeEvent.text),
                  onCancelButtonPress: () => search.onChange(""),
                },
              }
            : {}),
        }}
      />
      {actions.length ? (
        <Stack.Toolbar placement="right">
          {actions.map((a) =>
            a.menu ? (
              <Stack.Toolbar.Menu key={a.label} icon={a.icon} accessibilityLabel={a.label}>
                {a.menu.map((m) => (
                  <Stack.Toolbar.MenuAction key={m.label} icon={m.icon} destructive={m.destructive} onPress={m.onPress}>
                    {m.label}
                  </Stack.Toolbar.MenuAction>
                ))}
              </Stack.Toolbar.Menu>
            ) : (
              <Stack.Toolbar.Button key={a.label} icon={a.icon} accessibilityLabel={a.label} onPress={a.onPress} />
            ),
          )}
        </Stack.Toolbar>
      ) : null}
      {subtitle ? <Text style={[type.sub, styles.sub]}>{subtitle}</Text> : null}
    </>
  );
}

const styles = StyleSheet.create({
  sub: { paddingHorizontal: space.xl, marginTop: -2 },
});
