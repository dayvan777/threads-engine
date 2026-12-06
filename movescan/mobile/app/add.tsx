import { randomUUID } from "expo-crypto";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextStyle } from "react-native";
import { MAX_ITEMS } from "@/domain/inventory";
import { roomTotals } from "@/domain/rooms";
import { fmt, formatNumber } from "@/lib/i18n";
import { TextField } from "~/components/TextField";
import { SIZES, searchCatalogue, type Size } from "~/lib/catalogue";
import { fromCatalogue, fromSize } from "~/lib/editList";
import { useDraft } from "~/scan/DraftProvider";
import { useScan } from "~/scan/ScanProvider";
import { colors, fonts, space, tabular, type } from "~/theme";
import { Button } from "~/ui/Button";
import { haptics } from "~/ui/haptics";
import { SegmentedSizes } from "~/components/inventar/SegmentedSizes";
import { SFIcon } from "~/ui/SFIcon";
import { SheetScreen } from "~/ui/SheetScreen";

/**
 * Add items from the catalogue: search, one tap adds one piece and the sheet stays open for more. No match:
 * "… als eigenes Teil anlegen" asks only for a name and a size. The room comes from where + was tapped and can be
 * changed with the chips. At the list's limit adding is disabled with a line that says why.
 */
export default function AddScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ room?: string }>();
  const { t, locale } = useScan();
  const { items, act } = useDraft();
  const rooms = useMemo(() => {
    const list = roomTotals(items).map((r) => r.room);
    const r = params.room?.trim();
    return r && !list.includes(r) ? [...list, r] : list.length ? list : [t.editor.newItemRoom];
  }, [items, params.room, t.editor.newItemRoom]);
  const [room, setRoom] = useState(() => params.room?.trim() || rooms[0]!);
  const [query, setQuery] = useState("");
  const [custom, setCustom] = useState<{ name: string; size: Size; touched: boolean } | null>(null);
  const [added, setAdded] = useState<Record<string, number>>({});
  const results = useMemo(() => searchCatalogue(query, locale), [query, locale]);
  const atLimit = items.length >= MAX_ITEMS;
  const e = t.app.edit;

  const addCustom = () => {
    if (!custom || atLimit) return;
    if (!custom.name.trim()) return setCustom({ ...custom, touched: true });
    act({ t: "add", id: randomUUID(), room, fields: fromSize(custom.name, custom.size) });
    haptics.tick();
    setCustom(null);
    setQuery("");
  };

  return (
    <SheetScreen title={t.editor.add} closeLabel={e.done} onClose={() => router.back()} size="large">
      {atLimit ? <Text style={styles.limit} accessibilityRole="alert">{e.limit}</Text> : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.chipsWrap} keyboardShouldPersistTaps="handled">
        {rooms.map((r) => (
          <Pressable key={r} accessibilityRole="radio" accessibilityState={{ selected: r === room }} onPress={() => setRoom(r)}
            style={[styles.chip, r === room && styles.chipOn]}>
            <Text style={[styles.chipText, r === room && styles.chipTextOn]}>{r}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {custom ? (
        <View style={styles.custom}>
          <TextField
            label={t.editor.name}
            value={custom.name}
            maxLength={60}
            autoFocus
            onChangeText={(name) => setCustom({ ...custom, name })}
            onBlur={() => setCustom((c) => (c ? { ...c, touched: true } : c))}
            error={custom.touched && !custom.name.trim() && t.errors.required}
            returnKeyType="done"
            onSubmitEditing={addCustom}
          />
          <Text style={styles.label}>{e.size}</Text>
          <SegmentedSizes value={custom.size} label={e.size} onChange={(size) => setCustom({ ...custom, size })} />
          <Text style={type.sub}>{e.sizes[custom.size]} · {formatNumber(SIZES[custom.size].volumeM3, locale)} m³</Text>
          <Text style={type.caption}>{e.sizeNote}</Text>
          <Button label={e.addCustom} onPress={addCustom} disabled={atLimit} />
        </View>
      ) : (
        <>
          <View style={styles.search}>
            <SFIcon name="magnifyingglass" size={17} color={colors.ink2} />
            <TextInput
              accessibilityLabel={e.searchLabel}
              value={query}
              onChangeText={setQuery}
              placeholder={e.search}
              placeholderTextColor={colors.ink2}
              selectionColor={colors.kraft}
              autoFocus
              autoCorrect={false}
              returnKeyType="search"
              style={styles.input}
            />
          </View>
          <View style={styles.results}>
            {results.map((entry, i) => {
              const n = added[entry.id] ?? 0;
              return (
                <Pressable
                  key={entry.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${entry[locale]}, ${formatNumber(entry.volumeM3, locale)} m³`}
                  accessibilityHint={n ? `${e.added} ${n}×` : undefined}
                  accessibilityState={{ disabled: atLimit }}
                  disabled={atLimit}
                  onPress={() => {
                    act({ t: "add", id: randomUUID(), room, fields: fromCatalogue(entry, locale) });
                    haptics.tick();
                    setAdded((a) => ({ ...a, [entry.id]: n + 1 }));
                  }}
                  style={({ pressed }) => [styles.result, i > 0 && styles.sep, pressed && styles.pressed, atLimit && styles.off]}
                >
                  <Text style={[type.bodyMedium, styles.flex]} numberOfLines={1}>{entry[locale]}</Text>
                  <Text style={type.sub}>{formatNumber(entry.volumeM3, locale)} m³</Text>
                  {n ? (
                    <View style={styles.count}><Text style={styles.countText}>+{n}</Text></View>
                  ) : (
                    <View style={styles.plus}><SFIcon name="plus" size={15} weight="semibold" /></View>
                  )}
                </Pressable>
              );
            })}
            {query.trim() && !atLimit ? (
              <Pressable accessibilityRole="button" onPress={() => setCustom({ name: query.trim().slice(0, 60), size: "M", touched: false })}
                style={({ pressed }) => [styles.result, results.length > 0 && styles.sep, pressed && styles.pressed]}>
                <Text style={[type.bodyMedium, styles.flex, styles.customLink]} numberOfLines={1}>{fmt(e.customNamed, { name: query.trim() })}</Text>
              </Pressable>
            ) : null}
          </View>
        </>
      )}
    </SheetScreen>
  );
}

const styles = StyleSheet.create({
  chipsWrap: { marginHorizontal: -space.lg, flexGrow: 0 },
  chips: { gap: 8, paddingHorizontal: space.lg },
  chip: { height: 36, justifyContent: "center", paddingHorizontal: 14, borderRadius: 18, backgroundColor: colors.card },
  chipOn: { backgroundColor: colors.ink },
  chipText: { fontFamily: fonts.sans500, fontSize: 15, color: colors.ink },
  chipTextOn: { color: colors.white },
  search: { flexDirection: "row", alignItems: "center", gap: 8, height: 44, paddingHorizontal: 12, borderRadius: 22, backgroundColor: colors.fill },
  // The pill is the field; no second focus ring inside it on the web.
  input: { flex: 1, height: 44, fontFamily: fonts.sans400, fontSize: 17, color: colors.ink, ...Platform.select({ web: { outlineStyle: "none" } as unknown as TextStyle }) },
  results: { borderRadius: 26, backgroundColor: colors.card, overflow: "hidden" },
  result: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 52, paddingHorizontal: 16 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.sep },
  pressed: { backgroundColor: "#F8F7F5" },
  off: { opacity: 0.4 },
  flex: { flex: 1 },
  plus: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.fill, alignItems: "center", justifyContent: "center" },
  count: { minWidth: 26, height: 26, borderRadius: 13, paddingHorizontal: 6, backgroundColor: colors.kraft, alignItems: "center", justifyContent: "center" },
  countText: { fontFamily: fonts.sans600, fontSize: 13, color: colors.white, fontVariant: tabular },
  customLink: { textDecorationLine: "underline" },
  limit: { fontFamily: fonts.sans500, fontSize: 15, lineHeight: 20, color: colors.red },
  custom: { gap: 10 },
  label: { fontFamily: fonts.sans500, fontSize: 15, color: colors.ink2, marginLeft: 4 },
});
