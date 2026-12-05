import Plus from "lucide-react-native/icons/plus";
import Search from "lucide-react-native/icons/search";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import type { Locale } from "@/domain/funFacts";
import { fmt, formatNumber, type Dict } from "@/lib/i18n";
import { Button } from "~/components/Button";
import { Sheet } from "~/components/Sheet";
import { TextField } from "~/components/TextField";
import { SIZES, searchCatalogue, type Size } from "~/lib/catalogue";
import { fromCatalogue, fromSize, type NewItemFields } from "~/lib/editList";
import { colors, fonts, radius, space, type } from "~/theme";
import { SheetHeader } from "./SheetHeader";

const SIZE_KEYS = Object.keys(SIZES) as Size[];

/**
 * Add items from the catalogue (Sortly, TapCook): search with autofocus, one tap adds one piece and the sheet
 * stays open for more. No match: "Eigenes Teil anlegen" asks only for a name and a size. The room comes from
 * the section the + was tapped in and can be changed with the chips. At the list's limit (MAX_ITEMS) adding
 * would do nothing, so the results and the custom form are disabled under a hint that says why.
 */
export function AddSheet({ t, locale, rooms, room: initialRoom, atLimit, onAdd, onClose }: {
  t: Dict;
  locale: Locale;
  rooms: string[];
  room: string;
  atLimit: boolean;
  onAdd: (room: string, fields: NewItemFields) => void;
  onClose: () => void;
}) {
  const [room, setRoom] = useState(initialRoom);
  const [query, setQuery] = useState("");
  const [custom, setCustom] = useState<{ name: string; size: Size; touched: boolean } | null>(null);
  const [added, setAdded] = useState<Record<string, number>>({});
  const results = useMemo(() => searchCatalogue(query, locale), [query, locale]);
  const e = t.app.edit;

  const addCustom = () => {
    if (!custom || atLimit) return;
    if (!custom.name.trim()) return setCustom({ ...custom, touched: true });
    onAdd(room, fromSize(custom.name, custom.size));
    setCustom(null);
    setQuery("");
  };

  return (
    <Sheet onDismiss={onClose} dismissLabel={e.done}>
      <SheetHeader title={t.editor.add} action={e.done} onAction={onClose} />
      {atLimit ? (
        <Text style={styles.limit} accessibilityRole="alert">{e.limit}</Text>
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} keyboardShouldPersistTaps="handled">
        {rooms.map((r) => (
          <Pressable
            key={r}
            accessibilityRole="radio"
            accessibilityState={{ selected: r === room }}
            onPress={() => setRoom(r)}
            style={[styles.chip, r === room && styles.chipOn]}
          >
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
          <Text style={styles.fieldLabel}>{e.size}</Text>
          <View style={styles.sizes} accessibilityRole="radiogroup">
            {SIZE_KEYS.map((k) => (
              <Pressable
                key={k}
                accessibilityRole="radio"
                accessibilityLabel={`${k}, ${e.sizes[k]}`}
                accessibilityState={{ selected: custom.size === k }}
                onPress={() => setCustom({ ...custom, size: k })}
                style={[styles.size, custom.size === k && styles.sizeOn]}
              >
                <Text style={[styles.sizeText, custom.size === k && styles.sizeTextOn]}>{k}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.sizeHint}>
            {e.sizes[custom.size]} · {formatNumber(SIZES[custom.size].volumeM3, locale)} m³
          </Text>
          <Text style={styles.fine}>{e.sizeNote}</Text>
          <Button label={e.addCustom} onPress={addCustom} disabled={atLimit} />
        </View>
      ) : (
        <>
          <View style={styles.search}>
            <Search size={18} color={colors.inkMuted} strokeWidth={2.2} />
            <TextInput
              accessibilityLabel={e.searchLabel}
              value={query}
              onChangeText={setQuery}
              placeholder={e.search}
              placeholderTextColor="rgba(255,255,255,0.35)"
              selectionColor={colors.ink}
              keyboardAppearance="light"
              autoFocus
              autoCorrect={false}
              returnKeyType="search"
              style={styles.searchInput}
            />
          </View>
          <ScrollView style={styles.results} keyboardShouldPersistTaps="handled">
            {results.map((entry) => {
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
                    onAdd(room, fromCatalogue(entry, locale));
                    setAdded((a) => ({ ...a, [entry.id]: n + 1 }));
                  }}
                  style={({ pressed }) => [styles.result, pressed && styles.resultPressed, atLimit && styles.off]}
                >
                  <Text style={styles.resultName} numberOfLines={1}>{entry[locale]}</Text>
                  <Text style={styles.resultVol}>{formatNumber(entry.volumeM3, locale)} m³</Text>
                  {n ? (
                    <View style={styles.count}><Text style={styles.countText}>+{n}</Text></View>
                  ) : (
                    <View style={styles.plus}><Plus size={16} color={colors.ink} strokeWidth={2.6} /></View>
                  )}
                </Pressable>
              );
            })}
            {query.trim() && !atLimit ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => setCustom({ name: query.trim().slice(0, 60), size: "M", touched: false })}
                style={({ pressed }) => [styles.result, pressed && styles.resultPressed]}
              >
                <Text style={[styles.resultName, styles.customLink]} numberOfLines={1}>
                  {fmt(e.customNamed, { name: query.trim() })}
                </Text>
              </Pressable>
            ) : null}
          </ScrollView>
        </>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  chips: { gap: space.sm },
  chip: { minHeight: 38, justifyContent: "center", paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: colors.mist },
  chipOn: { backgroundColor: colors.ink },
  chipText: { ...type.ui, fontSize: 15 },
  chipTextOn: { color: colors.white },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    minHeight: 48,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.mist,
  },
  searchInput: { flex: 1, minHeight: 48, fontFamily: fonts.sans500, fontSize: 17, color: colors.ink },
  results: { maxHeight: 300, marginHorizontal: -space.sm },
  result: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: 52, paddingHorizontal: space.sm, borderRadius: radius.md },
  resultPressed: { backgroundColor: colors.mist },
  resultName: { flex: 1, fontFamily: fonts.sans500, fontSize: 17, color: colors.ink },
  resultVol: { fontFamily: fonts.sans500, fontSize: 15, color: colors.inkSoft, fontVariant: ["tabular-nums"] },
  plus: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.mist, alignItems: "center", justifyContent: "center" },
  count: { minWidth: 30, height: 30, borderRadius: 15, paddingHorizontal: 6, backgroundColor: colors.yellow, alignItems: "center", justifyContent: "center" },
  countText: { fontFamily: fonts.sans700, fontSize: 14, color: colors.ink, fontVariant: ["tabular-nums"] },
  customLink: { color: colors.ink, textDecorationLine: "underline" },
  off: { opacity: 0.4 },
  limit: {
    ...type.body,
    color: colors.ink,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    backgroundColor: colors.yellow,
  },
  custom: { gap: space.sm },
  fieldLabel: { ...type.ui },
  sizes: { flexDirection: "row", gap: space.sm },
  size: { flex: 1, minHeight: 46, alignItems: "center", justifyContent: "center", borderRadius: radius.md, backgroundColor: colors.mist },
  sizeOn: { backgroundColor: colors.ink },
  sizeText: { fontFamily: fonts.sans600, fontSize: 16, color: colors.ink },
  sizeTextOn: { color: colors.white },
  sizeHint: { ...type.bodySoft },
  fine: { ...type.label, marginBottom: space.sm },
});
