import { useEffect, useRef, type ComponentRef } from "react";
import { Pressable, ScrollView, StyleSheet, Text } from "react-native";
import { camera, colors, fonts } from "~/theme";
import { SFIcon } from "~/ui/SFIcon";

/**
 * The room you are in, one tap while filming: the usual rooms, the ones you added, and "+" for another. The
 * active one is white; tapping it again untags.
 */
export function RoomChips({ rooms, active, label, addLabel, onPick, onAdd }: {
  rooms: string[];
  active: string | null;
  label: string;
  addLabel: string;
  onPick: (room: string | null) => void;
  onAdd: () => void;
}) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  // A room added at the end scrolls into view.
  useEffect(() => {
    if (active && rooms.indexOf(active) === rooms.length - 1) scroll.current?.scrollToEnd({ animated: false });
  }, [active, rooms]);
  return (
    <ScrollView ref={scroll} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}
      accessibilityRole="radiogroup" accessibilityLabel={label}>
      {rooms.map((r) => {
        const on = r === active;
        return (
          <Pressable key={r} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => onPick(on ? null : r)}
            style={[styles.chip, on && styles.on]} hitSlop={{ top: 6, bottom: 6 }}>
            <Text style={[styles.text, on && styles.textOn]}>{r}</Text>
          </Pressable>
        );
      })}
      <Pressable accessibilityRole="button" accessibilityLabel={addLabel} onPress={onAdd} style={styles.add} hitSlop={{ top: 6, bottom: 6 }}>
        <SFIcon name="plus" size={15} color={camera.muted} weight="semibold" />
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexGrow: 1, justifyContent: "center", alignItems: "center", gap: 6, paddingHorizontal: 16 },
  chip: { height: 34, borderRadius: 17, paddingHorizontal: 12, justifyContent: "center" },
  on: { backgroundColor: colors.white },
  text: { fontFamily: fonts.sans500, fontSize: 15, color: camera.muted },
  textOn: { fontFamily: fonts.sans600, color: colors.ink },
  add: { height: 34, width: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
});
