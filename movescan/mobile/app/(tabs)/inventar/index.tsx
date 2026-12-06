import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { LayoutAnimation, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Item } from "@/domain/inventory";
import { MAX_ITEMS } from "@/domain/inventory";
import { roomTotals } from "@/domain/rooms";
import { fmt, formatNumber } from "@/lib/i18n";
import { itemsText } from "~/lib/crew";
import type { EditAction } from "~/lib/editList";
import { FILTERS, filterCounts, filteredSections, isUncertain, type Filter } from "~/lib/inventoryFilter";
import { objectForRoom } from "~/lib/objects";
import { ItemRow } from "~/components/inventar/ItemRow";
import { Toast } from "~/components/Toast";
import { useReduceMotion } from "~/components/useReduceMotion";
import { useDraft } from "~/scan/DraftProvider";
import { useScan } from "~/scan/ScanProvider";
import { colors, fonts, space, tabular, type } from "~/theme";
import { askText, showActions } from "~/ui/dialogs";
import { ObjectImage } from "~/ui/ObjectImage";
import { SFIcon } from "~/ui/SFIcon";
import { TabHeader } from "~/ui/TabHeader";
import { tabBarSpace } from "~/ui/tabBarSpace";

const UNDO_MS = 5000;

/**
 * The inventory by room: filter chips (all, to check, fragile, to take apart), header search, the system stepper
 * on every row, row actions, "Teil hinzufügen" per room. Edits stay on the phone until "Sichern" in the live-sum
 * bar above the tab bar.
 */
export default function InventarScreen() {
  const router = useRouter();
  const reduce = useReduceMotion();
  const params = useLocalSearchParams<{ filter?: string; n?: string }>();
  const insets = useSafeAreaInsets();
  const { t, locale, state } = useScan();
  const { items, totals, act: dispatch, removed, status } = useDraft();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const i = t.app.inventar;

  // "Prüfen" on Mein Umzug opens the list on the items to check.
  useEffect(() => {
    if (params.filter && (FILTERS as readonly string[]).includes(params.filter)) setFilter(params.filter as Filter);
  }, [params.filter, params.n]);

  useEffect(() => {
    if (!removed) return;
    const id = setTimeout(() => dispatch({ t: "forgetUndo" }), UNDO_MS);
    return () => clearTimeout(id);
  }, [removed, dispatch]);

  const counts = useMemo(() => filterCounts(items), [items]);
  const sections = useMemo(() => filteredSections(items, filter, query), [items, filter, query]);
  const rooms = useMemo(() => roomTotals(items).map((r) => r.room), [items]);
  if (state.k !== "done") return null;

  const act = (a: EditAction) => {
    // Rows slide in and out; numbers change without animation.
    if (!reduce && (a.t === "remove" || a.t === "undo" || a.t === "move")) {
      LayoutAnimation.configureNext(LayoutAnimation.create(200, "easeInEaseOut", "opacity"));
    }
    dispatch(a);
  };

  const moveTo = (it: Item) =>
    showActions({
      title: t.app.edit.moveTitle,
      cancel: i.cancel,
      actions: [
        ...rooms.filter((r) => r !== it.room).map((room) => ({ label: room, onPress: () => act({ t: "move", id: it.id, room }) })),
        {
          label: i.newRoom,
          onPress: () => askText({ title: i.newRoomPrompt, ok: t.app.edit.apply, cancel: i.cancel, onDone: (room) => act({ t: "move", id: it.id, room }) }),
        },
      ],
    });

  const actionsFor = (it: Item) => [
    {
      label: i.rename,
      icon: "pencil" as const,
      onPress: () => askText({ title: t.app.edit.renameTitle, initial: it.name, ok: t.app.edit.apply, cancel: i.cancel, onDone: (name) => act({ t: "rename", id: it.id, name }) }),
    },
    { label: i.move, icon: "arrow.right.arrow.left" as const, onPress: () => moveTo(it) },
    ...(isUncertain(it) ? [{ label: i.confirm, icon: "checkmark.circle" as const, onPress: () => act({ t: "confirm", id: it.id }) }] : []),
    { label: i.remove, icon: "trash" as const, destructive: true, onPress: () => act({ t: "remove", id: it.id }) },
  ];

  const add = (room: string) => router.push({ pathname: "/add", params: { room } });
  const atLimit = items.length >= MAX_ITEMS;

  return (
    <View style={styles.screen}>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content} keyboardDismissMode="on-drag">
        <TabHeader
          title={i.title}
          subtitle={fmt(i.sub, { items: itemsText(t, totals.itemCount), v: formatNumber(totals.volumeM3, locale), kg: formatNumber(totals.weightKg, locale, 0) })}
          search={{ placeholder: i.search, label: i.searchLabel, cancel: i.searchDone, onChange: setQuery }}
          actions={atLimit ? [] : [{ icon: "plus", label: t.editor.add, onPress: () => add(rooms[0] ?? t.editor.newItemRoom) }]}
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsWrap} contentContainerStyle={styles.chips}
          accessibilityRole="tablist" accessibilityLabel={i.filtersLabel}>
          {FILTERS.map((f) => {
            const on = f === filter;
            return (
              <Pressable key={f} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => setFilter(f)}
                style={({ pressed }) => [styles.chip, on && styles.chipOn, pressed && !on && styles.chipPressed]}>
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{i.filters[f]}</Text>
                <Text style={[styles.chipCount, on && styles.chipCountOn]}>{counts[f]}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {status === "error" || status === "invalid" ? (
          <Text style={styles.error} accessibilityRole="alert">{status === "invalid" ? t.editor.invalid : i.saveError}</Text>
        ) : null}

        {sections.length === 0 ? <Text style={[type.sub, styles.none]}>{i.none}</Text> : null}

        {sections.map((s) => (
          <View key={s.room} style={styles.section}>
            <View style={styles.head}>
              <ObjectImage name={objectForRoom(s.room, items)} width={40} height={40} style={styles.headObject} />
              <Text style={[type.section, styles.room]} accessibilityRole="header" numberOfLines={1}>{s.room}</Text>
              <Text style={type.sub}>{`${formatNumber(s.vol, locale)} m³ · ${itemsText(t, s.count)}`}</Text>
            </View>
            <View style={styles.card}>
              {s.list.map((it, idx) => (
                <View key={it.id}>
                  <ItemRow
                    item={it}
                    t={t}
                    locale={locale}
                    actions={actionsFor(it)}
                    onActions={() => showActions({ title: it.name, cancel: i.cancel, actions: actionsFor(it) })}
                    onQty={(qty) => act({ t: "setQty", id: it.id, qty })}
                  />
                  {idx > 0 ? <View style={styles.sep} /> : null}
                </View>
              ))}
              {!atLimit && filter === "all" && !query ? (
                <Pressable accessibilityRole="button" accessibilityLabel={`${i.add}, ${s.room}`} onPress={() => add(s.room)}
                  style={({ pressed }) => [styles.add, pressed && styles.addPressed]}>
                  <View style={styles.sep} />
                  <View style={styles.addIcon}><SFIcon name="plus" size={15} weight="semibold" /></View>
                  <Text style={type.bodyMedium}>{i.add}</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        ))}
      </ScrollView>
      {removed ? (
        <Toast message={fmt(t.app.edit.removed, { name: removed.item.name })} action={t.app.edit.undo} onAction={() => act({ t: "undo" })} bottom={insets.bottom + UNDO_LIFT} />
      ) : null}
    </View>
  );
}

/** Above the tab bar and the live-sum accessory: the safe-area bottom (which includes the bar) plus the accessory. */
const UNDO_LIFT = 70;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingBottom: tabBarSpace + 70 },
  chipsWrap: { marginTop: 18, flexGrow: 0 },
  chips: { gap: 8, paddingHorizontal: space.lg },
  chip: { height: 36, borderRadius: 18, paddingHorizontal: 14, backgroundColor: colors.card, flexDirection: "row", alignItems: "center", gap: 6 },
  chipOn: { backgroundColor: colors.ink },
  chipPressed: { backgroundColor: "#F8F7F5" },
  chipText: { fontFamily: fonts.sans500, fontSize: 15, color: colors.ink },
  chipTextOn: { color: colors.white },
  chipCount: { fontFamily: fonts.sans600, fontSize: 15, color: colors.ink2, fontVariant: tabular },
  chipCountOn: { color: "rgba(255,255,255,0.7)" },
  error: { marginTop: space.md, marginHorizontal: space.xl, fontFamily: fonts.sans500, fontSize: 15, lineHeight: 20, color: colors.red },
  none: { marginTop: space.xxl, paddingHorizontal: space.xl },
  section: { marginTop: 20 },
  head: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: space.xl, marginBottom: 8, minHeight: 40 },
  headObject: { marginLeft: -4 },
  room: { flex: 1 },
  card: { marginHorizontal: space.lg, borderRadius: 26, backgroundColor: colors.card, overflow: "hidden" },
  sep: { position: "absolute", top: 0, left: 16, right: 0, height: StyleSheet.hairlineWidth, backgroundColor: colors.sep },
  add: { flexDirection: "row", alignItems: "center", gap: 10, height: 52, paddingHorizontal: 16, backgroundColor: colors.card },
  addPressed: { backgroundColor: "#F8F7F5" },
  addIcon: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.fill, alignItems: "center", justifyContent: "center" },
});
