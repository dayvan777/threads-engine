import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, fonts, space, type } from "~/theme";
import { GlassButton, GlassCapsule } from "./GlassButton";
import { showActions } from "./dialogs";
import type { HeaderAction, HeaderSearch } from "./header";
import { SFIcon } from "./SFIcon";

/** Web stand-in for the native large-title header: glass buttons top right, the title, the subtitle. */
export function TabHeader({ title, subtitle, actions = [], grouped, search }: {
  title: string;
  subtitle?: string;
  actions?: HeaderAction[];
  grouped?: boolean;
  search?: HeaderSearch;
}) {
  const insets = useSafeAreaInsets();
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const press = (a: HeaderAction) => () =>
    a.menu ? showActions({ actions: a.menu.map((m) => ({ label: m.label, destructive: m.destructive, onPress: m.onPress })), cancel: a.cancel }) : a.onPress();
  const all: HeaderAction[] = [
    ...(search ? [{ icon: "magnifyingglass" as const, label: search.label, onPress: () => setSearching((v) => !v) }] : []),
    ...actions,
  ];
  return (
    <View style={{ paddingTop: insets.top + 2 }}>
      <View style={styles.bar}>
        {grouped ? (
          <GlassCapsule items={all.map((a) => ({ icon: a.icon, label: a.label, onPress: press(a) }))} />
        ) : (
          all.map((a) => <GlassButton key={a.label} icon={a.icon} label={a.label} onPress={press(a)} iconSize={20} />)
        )}
      </View>
      <Text style={[type.largeTitle, styles.title]} accessibilityRole="header">{title}</Text>
      {subtitle ? <Text style={[type.sub, styles.sub]}>{subtitle}</Text> : null}
      {search && searching ? (
        <View style={styles.search}>
          <SFIcon name="magnifyingglass" size={17} color={colors.ink2} />
          <TextInput
            autoFocus
            value={query}
            accessibilityLabel={search.label}
            placeholder={search.placeholder}
            placeholderTextColor={colors.ink2}
            onChangeText={(v) => {
              setQuery(v);
              search.onChange(v);
            }}
            style={styles.input}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { height: 52, flexDirection: "row", justifyContent: "flex-end", alignItems: "center", gap: 10, paddingHorizontal: space.lg },
  title: { paddingHorizontal: space.xl, marginTop: 2 },
  sub: { paddingHorizontal: space.xl, marginTop: 2 },
  search: {
    flexDirection: "row", alignItems: "center", gap: 8, height: 40, marginTop: space.md, marginHorizontal: space.lg,
    paddingHorizontal: 12, borderRadius: 20, backgroundColor: colors.fill,
  },
  input: { flex: 1, height: 40, fontFamily: fonts.sans400, fontSize: 17, color: colors.ink },
});
