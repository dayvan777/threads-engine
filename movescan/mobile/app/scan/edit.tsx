import { randomUUID } from "expo-crypto";
import Plus from "lucide-react-native/icons/plus";
import { Redirect, useRouter } from "expo-router";
import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { LayoutAnimation, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Item } from "@/domain/inventory";
import { MAX_ITEMS } from "@/domain/inventory";
import { roomTotals } from "@/domain/rooms";
import { computeTotals } from "@/domain/totals";
import { LoadBar } from "~/components/LoadBar";
import { editFooter } from "~/lib/editFooter";
import { vehicleName } from "~/lib/inventoryList";
import { laderaum } from "~/lib/laderaum";
import { rankedRooms } from "~/lib/resultFacts";
import { roomColorMap } from "~/lib/roomColors";
import { fmt, formatNumber } from "@/lib/i18n";
import { Button } from "~/components/Button";
import { AddSheet } from "~/components/edit/AddSheet";
import { ItemRow } from "~/components/edit/ItemRow";
import { MoveSheet } from "~/components/edit/MoveSheet";
import { RenameSheet } from "~/components/edit/RenameSheet";
import { Footer } from "~/components/Footer";
import { Toast } from "~/components/Toast";
import { useReduceMotion } from "~/components/useReduceMotion";
import { editReducer, initEdit, itemsValid, type EditAction } from "~/lib/editList";
import { Cancelled } from "~/lib/scanGuard";
import { useScan } from "~/scan/ScanProvider";
import { colors, fonts, space, type } from "~/theme";

const UNDO_MS = 5000;

/** Edit the inventory (patterns §3): steppers, swipe to move/remove with undo, add from the catalogue. */
export default function EditScreen() {
  const { state } = useScan();
  if (state.k === "consent") return <Redirect href="/" />;
  if (state.k !== "done") return <Redirect href="/scan/result" />;
  return <Editor initial={state.result.items} />;
}

type SheetState = { k: "add"; room: string } | { k: "rename"; id: string } | { k: "move"; id: string } | null;

function Editor({ initial }: { initial: Item[] }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const { t, locale, saveItems } = useScan();
  const [s, dispatch] = useReducer(editReducer, initial, initEdit);
  const [editing, setEditing] = useState(false);
  const [openRow, setOpenRow] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const dragEnded = useRef(0);
  const onDragging = (d: boolean) => {
    setDragging(d);
    if (!d) dragEnded.current = Date.now();
  };
  const [sheet, setSheet] = useState<SheetState>(null);
  const [status, setStatus] = useState<"idle" | "saving" | "invalid" | "error">("idle");
  const [footerH, setFooterH] = useState(0);

  const totals = useMemo(() => computeTotals(s.items), [s.items]);
  const saved = useMemo(() => computeTotals(initial), [initial]);
  const foot = editFooter(saved, totals);
  // Each room keeps the colour it has on the result (by size there); rooms added here take the next free colours.
  const savedColors = useMemo(() => roomColorMap(rankedRooms(initial).map((r) => r.room)), [initial]);
  // Rooms with their totals (shared with the web), each with its items in list order.
  const sections = useMemo(
    () => roomTotals(s.items).map((r) => ({ ...r, list: s.items.filter((it) => it.room === r.room) })),
    [s.items],
  );
  const colorOf = useMemo(() => roomColorMap(sections.map((r) => r.room), savedColors), [sections, savedColors]);
  const bar = useMemo(() => laderaum(s.items, totals, colorOf), [s.items, totals, colorOf]);
  const rooms = sections.length ? sections.map((r) => r.room) : [t.editor.newItemRoom];
  const atLimit = s.items.length >= MAX_ITEMS;

  // The undo toast stays 5 s.
  useEffect(() => {
    if (!s.removed) return;
    const id = setTimeout(() => dispatch({ t: "forgetUndo" }), UNDO_MS);
    return () => clearTimeout(id);
  }, [s.removed]);

  const act = (a: EditAction) => {
    // Rows slide in and out (200 ms height change); numbers change without animation.
    if (!reduce && (a.t === "remove" || a.t === "undo" || a.t === "add" || a.t === "move")) {
      LayoutAnimation.configureNext(LayoutAnimation.create(200, "easeInEaseOut", "opacity"));
    }
    if (a.t === "remove") setOpenRow(null);
    dispatch(a);
    if (status !== "saving") setStatus("idle");
  };

  async function save() {
    if (!itemsValid(s.items)) return setStatus("invalid");
    setStatus("saving");
    try {
      await saveItems(s.items);
      router.back();
    } catch (e) {
      if (!(e instanceof Cancelled)) setStatus("error");
    }
  }

  const sheetItem = sheet && sheet.k !== "add" ? s.items.find((it) => it.id === sheet.id) : undefined;
  const e = t.app.edit;

  return (
    <View style={styles.screen}>
      <View style={[styles.nav, { paddingTop: insets.top }]}>
        <Button variant="text" label={t.editor.cancel} labelStyle={styles.navText} onPress={() => router.back()} />
        <Button
          variant="text"
          label={editing ? e.editDone : e.editMode}
          labelStyle={[styles.navText, editing && styles.navDone]}
          onPress={() => {
            setOpenRow(null);
            setEditing((v) => !v);
          }}
        />
      </View>

      <ScrollView
        scrollEnabled={!dragging}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}
        onScrollBeginDrag={() => setOpenRow(null)}
      >
        <Text style={type.heading} accessibilityRole="header">{t.editor.title}</Text>

        {sections.length === 0 ? (
          <View style={styles.empty}>
            <Text style={[type.body, styles.muted]}>{t.editor.empty}</Text>
            <Button
              variant="secondary"
              label={t.editor.add}
              icon={<Plus size={20} color={colors.ink} strokeWidth={2.4} />}
              onPress={() => setSheet({ k: "add", room: t.editor.newItemRoom })}
            />
          </View>
        ) : null}

        {sections.map(({ room, count, vol, list }) => (
          <View key={room} style={styles.section}>
            <View style={[styles.head, { backgroundColor: colorOf.get(room) ?? colors.mistDeep }]}>
              <Text style={styles.room} accessibilityRole="header" numberOfLines={1}>{room}</Text>
              <Text style={styles.sub}>{fmt(e.sectionSub, { v: formatNumber(vol, locale), n: count })}</Text>
            </View>
            <View style={styles.card}>
              {list.map((it, i) => (
                <View key={it.id} style={i > 0 && styles.divider}>
                  <ItemRow
                    item={it}
                    locale={locale}
                    t={t}
                    editing={editing}
                    open={openRow === it.id}
                    onOpen={() => setOpenRow(it.id)}
                    onClose={() => setOpenRow((o) => (o === it.id ? null : o))}
                    onDragging={onDragging}
                    onStep={(d) => act({ t: d > 0 ? "inc" : "dec", id: it.id })}
                    onSetQty={(qty) => act({ t: "setQty", id: it.id, qty })}
                    onRename={() => {
                      // A tap on an open row closes it; the end of a swipe is not a tap.
                      if (Date.now() - dragEnded.current < 400) return;
                      if (openRow) return setOpenRow(null);
                      setSheet({ k: "rename", id: it.id });
                    }}
                    onMove={() => {
                      setOpenRow(null);
                      setSheet({ k: "move", id: it.id });
                    }}
                    onRemove={() => act({ t: "remove", id: it.id })}
                  />
                </View>
              ))}
              {!atLimit ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${t.editor.add}, ${room}`}
                  onPress={() => setSheet({ k: "add", room })}
                  style={({ pressed }) => [styles.addRow, styles.divider, pressed && styles.pressed]}
                >
                  <Plus size={18} color={colors.ink} strokeWidth={2.6} />
                  <Text style={styles.addText}>{t.editor.add}</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        ))}
      </ScrollView>

      <View onLayout={(ev) => setFooterH(ev.nativeEvent.layout.height)}>
        <Footer line>
          {status === "invalid" || status === "error" ? (
            <Text style={styles.error} accessibilityRole="alert">
              {status === "invalid" ? t.editor.invalid : t.editor.saveError}
            </Text>
          ) : null}
          <View accessibilityLiveRegion="polite">
            <View style={styles.footLine}>
              <Text style={styles.total}>
                {formatNumber(foot.volumeM3, locale)} m³
                {foot.deltaM3 !== 0 ? (
                  <Text style={styles.delta}>
                    {"  "}
                    {fmt(e.delta, { d: `${foot.deltaM3 > 0 ? "+" : "−"}${formatNumber(Math.abs(foot.deltaM3), locale)}` })}
                  </Text>
                ) : null}
              </Text>
              <Text style={[styles.vehicleLine, foot.change !== "same" && styles.switched]} numberOfLines={1}>
                {foot.change === "up"
                  ? fmt(e.needs, { vehicle: vehicleName(t, foot) })
                  : foot.change === "down"
                    ? e.enough[foot.vehicle]
                    : fmt(e.footerLoad, { vehicle: vehicleName(t, foot), p: foot.loadPct })}
              </Text>
            </View>
            <View style={styles.mini}>
              <LoadBar model={bar} />
            </View>
          </View>
          <Button label={status === "saving" ? t.editor.saving : t.editor.save} busy={status === "saving"} onPress={() => void save()} />
        </Footer>
      </View>

      {s.removed ? (
        <Toast
          message={fmt(e.removed, { name: s.removed.item.name })}
          action={e.undo}
          onAction={() => act({ t: "undo" })}
          bottom={footerH + space.sm}
        />
      ) : null}

      {sheet?.k === "add" ? (
        <AddSheet
          t={t}
          locale={locale}
          rooms={rooms.includes(sheet.room) ? rooms : [...rooms, sheet.room]}
          room={sheet.room}
          atLimit={atLimit}
          onAdd={(room, fields) => act({ t: "add", id: randomUUID(), room, fields })}
          onClose={() => setSheet(null)}
        />
      ) : null}
      {sheet?.k === "rename" && sheetItem ? (
        <RenameSheet t={t} name={sheetItem.name} onRename={(name) => act({ t: "rename", id: sheetItem.id, name })} onClose={() => setSheet(null)} />
      ) : null}
      {sheet?.k === "move" && sheetItem ? (
        <MoveSheet
          t={t}
          rooms={rooms}
          current={sheetItem.room}
          onMove={(room) => act({ t: "move", id: sheetItem.id, room })}
          onClose={() => setSheet(null)}
        />
      ) : null}
    </View>
  );
}

const tabular = { fontVariant: ["tabular-nums" as const] };
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  nav: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: space.md },
  navText: { color: colors.ink, fontFamily: fonts.sans600, fontSize: 17 },
  navDone: { fontFamily: fonts.sans700, textDecorationLine: "underline" },
  content: { paddingHorizontal: space.xl, paddingTop: space.sm, paddingBottom: space.x4 },
  muted: { color: colors.inkSoft },
  empty: { marginTop: space.xxl, gap: space.lg },
  section: { marginTop: space.xxl, borderRadius: 24, overflow: "hidden", backgroundColor: colors.mist },
  head: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: space.md, paddingHorizontal: space.lg, paddingTop: 14, paddingBottom: 12 },
  room: { flexShrink: 1, fontFamily: fonts.display800, fontSize: 21, lineHeight: 25, letterSpacing: -0.4, color: colors.ink },
  sub: { fontFamily: fonts.sans700, fontSize: 15, lineHeight: 20, color: colors.ink, ...tabular },
  card: { backgroundColor: colors.mist },
  divider: { borderTopWidth: 1, borderColor: colors.line },
  addRow: { flexDirection: "row", alignItems: "center", gap: space.sm, minHeight: 54, paddingHorizontal: space.lg },
  pressed: { backgroundColor: colors.mistDeep },
  addText: { fontFamily: fonts.sans700, fontSize: 16, color: colors.ink },
  error: { ...type.label, fontFamily: fonts.sans600, color: colors.danger },
  footLine: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: space.md },
  total: { fontFamily: fonts.display800, fontSize: 26, lineHeight: 30, letterSpacing: -0.7, color: colors.ink, ...tabular },
  delta: { fontFamily: fonts.sans700, fontSize: 15, letterSpacing: 0, color: colors.ink },
  mini: { marginTop: space.sm, marginBottom: space.xs },
  vehicleLine: { flexShrink: 1, fontFamily: fonts.sans500, fontSize: 15, lineHeight: 20, color: colors.inkSoft, ...tabular },
  switched: { fontFamily: fonts.sans700, color: colors.ink, backgroundColor: colors.yellow, overflow: "hidden", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
});
