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
            <Search size={18} color={colors.muted} strokeWidth={1.75} />
            <TextInput
              accessibilityLabel={e.searchLabel}
              value={query}
              onChangeText={setQuery}
              placeholder={e.search}
              placeholderTextColor="rgba(255,255,255,0.35)"
              selectionColor={colors.sand}
              keyboardAppearance="dark"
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
                    <View style={styles.plus}><Plus size={16} color={colors.cream} strokeWidth={2} /></View>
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
  chip: { minHeight: 36, justifyContent: "center", paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line },
  chipOn: { borderColor: "rgba(232,189,140,0.6)", backgroundColor: "rgba(232,189,140,0.08)" },
  chipText: { ...type.ui, color: colors.soft },
  chipTextOn: { color: colors.sand },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    minHeight: 48,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.coal800,
  },
  searchInput: { flex: 1, minHeight: 48, fontFamily: fonts.sans400, fontSize: 17, color: colors.text },
  results: { maxHeight: 300, marginHorizontal: -space.sm },
  result: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: 52, paddingHorizontal: space.sm, borderRadius: radius.md },
  resultPressed: { backgroundColor: colors.coal800 },
  resultName: { flex: 1, fontFamily: fonts.sans400, fontSize: 17, color: colors.text },
  resultVol: { fontFamily: fonts.sans400, fontSize: 14, color: colors.muted, fontVariant: ["tabular-nums"] },
  plus: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.coal700, alignItems: "center", justifyContent: "center" },
  count: { minWidth: 28, height: 28, borderRadius: 14, paddingHorizontal: 6, backgroundColor: colors.sand, alignItems: "center", justifyContent: "center" },
  countText: { fontFamily: fonts.sans600, fontSize: 13, color: colors.coal950, fontVariant: ["tabular-nums"] },
  customLink: { color: colors.sand },
  off: { opacity: 0.4 },
  limit: {
    ...type.body,
    color: colors.sand,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    backgroundColor: "rgba(232,189,140,0.08)",
  },
  custom: { gap: space.sm },
  fieldLabel: { ...type.ui, color: colors.text },
  sizes: { flexDirection: "row", gap: space.sm },
  size: { flex: 1, minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: radius.md, borderWidth: 1, borderColor: colors.line },
  sizeOn: { borderColor: colors.sand, backgroundColor: "rgba(232,189,140,0.08)" },
  sizeText: { fontFamily: fonts.sans500, fontSize: 16, color: colors.soft },
  sizeTextOn: { color: colors.sand },
  sizeHint: { ...type.bodyMuted, color: colors.soft },
  fine: { ...type.label, marginBottom: space.sm },
});
