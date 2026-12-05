import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Locale } from "@/domain/funFacts";
import type { Item } from "@/domain/inventory";
import { fmt, formatNumber, type Dict } from "@/lib/i18n";
import { colors, fonts, space } from "~/theme";
import { Stepper } from "./Stepper";
import { SwipeRow } from "./SwipeRow";

/**
 * One inventory row: the full name (two lines, tap to rename) with size and weight per piece and quiet
 * "zerbrechlich" / "abbauen" tags under it, stepper on the right.
 * Swipe left for move/remove; in edit mode a red minus button removes instead. VoiceOver gets both as actions.
 */
export function ItemRow({ item, locale, t, editing, open, onOpen, onClose, onDragging, onStep, onSetQty, onRename, onMove, onRemove }: {
  item: Item;
  locale: Locale;
  t: Dict;
  editing: boolean;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  onDragging: (dragging: boolean) => void;
  onStep: (delta: 1 | -1) => void;
  onSetQty: (qty: number) => void;
  onRename: () => void;
  onMove: () => void;
  onRemove: () => void;
}) {
  const e = t.app.edit;
  const removeLabel = fmt(t.editor.removeConfirm, { name: item.name });
  const row = (
    <View style={styles.row}>
      {editing ? (
        <Pressable accessibilityRole="button" accessibilityLabel={removeLabel} onPress={onRemove} hitSlop={10} style={styles.minus}>
          <View style={styles.minusBar} />
        </Pressable>
      ) : null}
      <Pressable
        style={styles.name}
        onPress={onRename}
        accessibilityRole="button"
        accessibilityLabel={`${item.name}, ${item.qty}×`}
        accessibilityHint={e.renameTitle}
        accessibilityActions={[{ name: "move", label: e.move }, { name: "remove", label: removeLabel }]}
        onAccessibilityAction={(ev) => {
          // Only the two actions this row declares; anything else the system sends is ignored.
          if (ev.nativeEvent.actionName === "move") onMove();
          else if (ev.nativeEvent.actionName === "remove") onRemove();
        }}
      >
        <Text style={styles.title} numberOfLines={2}>{item.name}</Text>
        <Text style={styles.sub}>
          {fmt(e.perUnitWeight, { v: formatNumber(item.volumeM3, locale, 2), kg: formatNumber(item.weightKg, locale, 0) })}
          {item.fragile ? <Text style={styles.tag}>{`  ${e.fragile}`}</Text> : null}
          {item.needsDisassembly ? <Text style={styles.tag}>{`  ${e.disassembly}`}</Text> : null}
        </Text>
      </Pressable>
      <Stepper
        qty={item.qty}
        onStep={onStep}
        onSet={onSetQty}
        labels={{ more: `${e.more}: ${item.name}`, less: `${e.less}: ${item.name}`, qty: fmt(e.qtyOf, { name: item.name }) }}
      />
    </View>
  );
  if (editing) return row;
  return (
    <SwipeRow
      open={open}
      onOpen={onOpen}
      onClose={onClose}
      onMove={onMove}
      onRemove={onRemove}
      onDragging={onDragging}
      labels={{ move: e.move, remove: t.editor.remove }}
    >
      {row}
    </SwipeRow>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: 60, paddingLeft: space.lg, paddingRight: space.md },
  minus: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.danger, alignItems: "center", justifyContent: "center" },
  minusBar: { width: 11, height: 2.5, borderRadius: 1, backgroundColor: colors.white },
  name: { flex: 1, minWidth: 0, paddingVertical: 10 },
  title: { fontFamily: fonts.sans600, fontSize: 17, lineHeight: 22, color: colors.ink },
  sub: { marginTop: 2, fontFamily: fonts.sans500, fontSize: 14, lineHeight: 19, color: colors.inkSoft, fontVariant: ["tabular-nums"] },
  tag: { fontFamily: fonts.sans700, color: colors.ink },
});
