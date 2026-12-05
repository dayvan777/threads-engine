import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Dict } from "@/lib/i18n";
import { Button } from "~/components/Button";
import { Icon } from "~/components/Icon";
import { Sheet } from "~/components/Sheet";
import { TextField } from "~/components/TextField";
import { colors, fonts, radius, space } from "~/theme";
import { SheetHeader } from "./SheetHeader";

/** Move one item to another room: tap a room, or name a new one. */
export function MoveSheet({ t, rooms, current, onMove, onClose }: {
  t: Dict; rooms: string[]; current: string; onMove: (room: string) => void; onClose: () => void;
}) {
  const [room, setRoom] = useState("");
  const move = (r: string) => {
    onMove(r);
    onClose();
  };
  return (
    <Sheet onDismiss={onClose} dismissLabel={t.editor.cancel}>
      <SheetHeader title={t.app.edit.moveTitle} action={t.editor.cancel} onAction={onClose} />
      <View style={styles.rooms}>
        {rooms.map((r) => {
          const here = r === current;
          return (
            <Pressable
              key={r}
              accessibilityRole="button"
              accessibilityState={{ disabled: here, selected: here }}
              disabled={here}
              onPress={() => move(r)}
              style={({ pressed }) => [styles.room, pressed && styles.pressed]}
            >
              <Text style={[styles.roomText, here && styles.here]}>{r}</Text>
              {here ? <Icon name="check" size={18} color={colors.sand} /> : null}
            </Pressable>
          );
        })}
      </View>
      <View style={styles.newRoom}>
        <TextField label={t.app.edit.newRoom} value={room} onChangeText={setRoom} maxLength={40} returnKeyType="done"
          onSubmitEditing={() => room.trim() && move(room)} />
        <Button label={t.app.edit.move} disabled={!room.trim()} onPress={() => move(room)} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  rooms: { borderRadius: radius.lg, backgroundColor: colors.coal800, overflow: "hidden" },
  room: { flexDirection: "row", alignItems: "center", minHeight: 50, paddingHorizontal: space.lg, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  pressed: { backgroundColor: colors.coal700 },
  roomText: { flex: 1, fontFamily: fonts.sans400, fontSize: 17, color: colors.text },
  here: { color: colors.sand },
  newRoom: { gap: space.xs },
});
