import { Pressable, StyleSheet } from "react-native";
import { Icon, type IconName } from "~/components/Icon";
import { camera, colors, radius } from "~/theme";

/** 48 pt square control in the bottom band (library shortcut, torch); `active` fills it yellow. */
export function IconButton({ icon, label, onPress, active, round }: {
  icon: IconName;
  label: string;
  onPress: () => void;
  active?: boolean;
  round?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label}
      accessibilityState={active === undefined ? undefined : { selected: active }}
      onPress={onPress} hitSlop={4}
      style={({ pressed }) => [styles.box, round && styles.round, active && styles.active, pressed && styles.pressed]}>
      <Icon name={icon} size={22} color={active ? colors.ink : camera.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { width: 48, height: 48, borderRadius: radius.md, backgroundColor: camera.raised, alignItems: "center", justifyContent: "center" },
  round: { borderRadius: 24 },
  active: { backgroundColor: camera.accent },
  pressed: { opacity: 0.7 },
});
