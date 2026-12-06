import { Linking, StyleSheet, Text, View } from "react-native";
import type { Dict } from "@/lib/i18n";
import { camera, space, type } from "~/theme";
import { Button } from "~/ui/Button";
import { SFIcon } from "~/ui/SFIcon";

/**
 * Takes the viewfinder's place when the camera is denied, restricted or fails to start.
 * Never a dead end: the photo library is always offered.
 */
export function DeniedState({ c, failed, onPhotos }: {
  c: Dict["app"]["capture"];
  failed?: boolean;
  onPhotos: () => void;
}) {
  const copy = failed ? c.failed : c.denied;
  return (
    <View style={styles.wrap}>
      <SFIcon name="camera.fill" size={40} color={camera.soft} />
      <Text style={[type.section, styles.center, styles.title]} accessibilityRole="header">{copy.title}</Text>
      <Text style={[type.body, styles.center, styles.text]}>{copy.text}</Text>
      <View style={styles.actions}>
        {failed ? null : <Button variant="light" label={c.denied.settings} onPress={() => void Linking.openSettings()} />}
        <Button variant={failed ? "light" : "clear"} label={c.denied.photos} onPress={onPhotos} />
      </View>
      {failed ? null : <Text style={[type.sub, styles.center, styles.muted]}>{c.denied.restricted}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: space.x3, gap: space.md },
  center: { textAlign: "center" },
  title: { color: camera.text, marginTop: space.sm },
  text: { color: camera.soft },
  muted: { color: camera.muted },
  actions: { alignSelf: "stretch", marginTop: space.md, gap: space.xs },
});
