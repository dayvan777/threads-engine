import { useVideoPlayer, VideoView } from "expo-video";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Dict } from "@/lib/i18n";
import { TopBar } from "~/components/capture/TopBar";
import { camera, fonts, radius, space, type } from "~/theme";
import { Button } from "~/ui/Button";

/** After stopping: play the clip back, then "Scan starten" or "Neu filmen". */
export function ReviewView({ c, uri, rooms, onStart, onAgain, onClose }: {
  c: Dict["app"]["capture"];
  uri: string;
  /** "Flur · Wohnzimmer · Küche" when rooms were tagged. */
  rooms?: string;
  onStart: () => void;
  onAgain: () => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const player = useVideoPlayer(uri, (p) => {
    p.loop = false;
    p.muted = true;
  });

  return (
    <View style={[styles.screen, { paddingTop: insets.top + space.xs, paddingBottom: insets.bottom + space.md }]}>
      <TopBar closeLabel={c.close} onClose={onClose}
        center={<Text style={styles.title} accessibilityRole="header">{c.review.title}</Text>} />
      <View style={styles.player}>
        <VideoView player={player} nativeControls contentFit="contain" style={StyleSheet.absoluteFill} />
      </View>
      <View style={styles.footer}>
        {rooms ? <Text style={[type.bodyMedium, styles.rooms]}>{rooms}</Text> : null}
        <Text style={[type.sub, styles.text]}>{c.review.text}</Text>
        <Button variant="light" label={c.review.start} onPress={onStart} style={styles.cta} />
        <Button variant="clear" label={c.review.again} onPress={onAgain} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: camera.bg },
  title: { fontFamily: fonts.sans600, fontSize: 17, color: camera.text },
  player: { flex: 1, marginHorizontal: space.lg, marginTop: space.md, borderRadius: radius.lg, overflow: "hidden", backgroundColor: "#000000" },
  footer: { paddingHorizontal: space.xl, paddingTop: space.lg, gap: space.sm },
  rooms: { color: camera.text, textAlign: "center" },
  text: { color: camera.muted, textAlign: "center" },
  cta: { marginTop: space.sm },
});
