import ArrowRightLeft from "lucide-react-native/icons/arrow-right-left";
import Trash2 from "lucide-react-native/icons/trash-2";
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { Animated, Easing, PanResponder, Pressable, StyleSheet, Text, View } from "react-native";
import { useReduceMotion } from "~/components/useReduceMotion";
import { colors, fonts } from "~/theme";

const ACTION_W = 80;
const ACTIONS_W = ACTION_W * 2;
/** Dragged past this share of the row, letting go deletes (full swipe). */
const FULL_SWIPE = 0.6;

/**
 * Swipe left to reveal "Verschieben" (yellow) and "Entfernen" (red), as FamCal; a full swipe deletes.
 * Only one row is open at a time (`open` is owned by the list). The same actions exist without the gesture
 * (accessibility actions and the edit mode), so the swipe is a shortcut, not the only way.
 */
export function SwipeRow({ children, open, onOpen, onClose, onMove, onRemove, onDragging, labels }: {
  children: ReactNode;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  onMove: () => void;
  onRemove: () => void;
  /** True while a horizontal drag runs, so the list can stop scrolling meanwhile. */
  onDragging: (dragging: boolean) => void;
  labels: { move: string; remove: string };
}) {
  const reduce = useReduceMotion();
  const x = useRef(new Animated.Value(0)).current;
  const rest = useRef(0);
  const width = useRef(0);
  const props = useRef({ onOpen, onClose, onRemove, onDragging, reduce });
  props.current = { onOpen, onClose, onRemove, onDragging, reduce };

  const settle = (to: number, done?: () => void) => {
    rest.current = to;
    if (props.current.reduce) {
      x.setValue(to);
      return done?.();
    }
    Animated.timing(x, { toValue: to, duration: 200, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(({ finished }) => {
      if (finished) done?.();
    });
  };

  useEffect(() => {
    if (!open && rest.current !== 0) settle(0);
    // settle only reads refs.
  }, [open]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
        onPanResponderGrant: () => props.current.onDragging(true),
        onPanResponderMove: (_, g) => x.setValue(Math.min(0, rest.current + g.dx)),
        onPanResponderRelease: (_, g) => {
          props.current.onDragging(false);
          const at = rest.current + g.dx;
          if (width.current && at < -width.current * FULL_SWIPE) {
            settle(-width.current, () => props.current.onRemove());
          } else if (at < -ACTIONS_W / 2 || g.vx < -0.5) {
            settle(-ACTIONS_W);
            props.current.onOpen();
          } else {
            settle(0);
            props.current.onClose();
          }
        },
        onPanResponderTerminate: () => {
          props.current.onDragging(false);
          settle(rest.current);
        },
        onPanResponderTerminationRequest: () => false,
      }),
    // Handlers read the latest props through refs.
    [x],
  );

  return (
    <View onLayout={(e) => (width.current = e.nativeEvent.layout.width)} style={styles.clip}>
      {/* Hidden at rest, so nothing shows through the card's rounded corners. */}
      <Animated.View
        style={[styles.actions, { opacity: x.interpolate({ inputRange: [-1, 0], outputRange: [1, 0], extrapolate: "clamp" }) }]}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        <Action label={labels.move} color={colors.yellow} fg={colors.ink} onPress={onMove} icon={<ArrowRightLeft size={20} color={colors.ink} strokeWidth={2.2} />} />
        <Action label={labels.remove} color={colors.danger} fg={colors.white} onPress={() => settle(-width.current, onRemove)} icon={<Trash2 size={20} color={colors.white} strokeWidth={2.2} />} />
      </Animated.View>
      <Animated.View style={[styles.front, { transform: [{ translateX: x }] }]} {...pan.panHandlers}>
        {children}
      </Animated.View>
    </View>
  );
}

function Action({ label, color, fg, icon, onPress }: { label: string; color: string; fg: string; icon: ReactNode; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.action, { backgroundColor: color }, pressed && { opacity: 0.8 }]}>
      {icon}
      <Text style={[styles.actionText, { color: fg }]} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: "hidden" },
  actions: { position: "absolute", top: 0, right: 0, bottom: 0, width: ACTIONS_W, flexDirection: "row" },
  action: { width: ACTION_W, alignItems: "center", justifyContent: "center", gap: 4 },
  actionText: { fontFamily: fonts.sans600, fontSize: 13, lineHeight: 17 },
  front: { backgroundColor: colors.mist },
});
