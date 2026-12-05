import { useVideoPlayer, VideoView } from "expo-video";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "~/components/Button";
import type { Dict } from "@/lib/i18n";
import { TopBar } from "~/components/capture/TopBar";
import { camera, radius, space, type } from "~/theme";

/** After stopping: play the clip back, then "Scan starten" or "Neu filmen". */
export function ReviewView({ c, uri, onStart, onAgain, onClose }: {
  c: Dict["app"]["capture"];
  uri: string;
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
    <View style={[styles.screen, { paddingTop: insets.top + space.sm, paddingBottom: insets.bottom + space.lg }]}>
      <TopBar closeLabel={c.close} onClose={onClose}
        center={<Text style={[type.ui, styles.title, { color: camera.text }]} accessibilityRole="header">{c.review.title}</Text>} />
      <View style={styles.player}>
        <VideoView player={player} nativeControls contentFit="contain" style={StyleSheet.absoluteFill} />
      </View>
      <View style={styles.footer}>
        <Text style={[type.body, styles.text]}>{c.review.text}</Text>
        <Button variant="accent" label={c.review.start} onPress={onStart} />
        <Button variant="textOnDark" label={c.review.again} onPress={onAgain} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: camera.bg },
  title: { lineHeight: 44 },
  player: {
    flex: 1,
    marginHorizontal: space.lg,
    marginTop: space.md,
    borderRadius: radius.lg,
    overflow: "hidden",
    backgroundColor: "#000000",
  },
  footer: { paddingHorizontal: space.xl, paddingTop: space.xl, gap: space.md },
  text: { color: camera.soft, textAlign: "center" },
});
