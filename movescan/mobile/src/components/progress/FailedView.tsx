import { StyleSheet, Text, View } from "react-native";
import { fmt, type Dict } from "@/lib/i18n";
import { FrameGrid } from "~/components/progress/FrameGrid";
import { StatusScreen } from "~/components/progress/StatusScreen";
import { failureActions, failureText, type FailAction } from "~/lib/failure";
import type { Frame } from "~/lib/progress";
import { colors, space, type } from "~/theme";
import { Button } from "~/ui/Button";
import { SFIcon } from "~/ui/SFIcon";

/**
 * What went wrong for this code, with the user's own frames when they are still here (no per-frame verdicts:
 * we cannot tell which frame was too dark). Content failures get two filming tips; the buttons depend on what
 * can help (see failureActions).
 */
export function FailedView({ t, code, frames, onAction }: { t: Dict; code: string; frames: Frame[]; onAction: (a: FailAction) => void }) {
  const text = failureText(code, t);
  const { actions, tips } = failureActions(code);
  const f = t.app.failed;
  const label: Record<FailAction, string> = { retry: t.scan.retry, refilm: f.refilm, photos: f.photos, home: f.home };

  return (
    <StatusScreen
      title={t.scan.failedTitle}
      body={text}
      bodyRole="alert"
      footer={actions.map((a, i) => (
        <Button
          key={a}
          variant={i === 0 ? "primary" : "plain"}
          label={label[a]}
          icon={i === 0 ? (a === "retry" ? "arrow.counterclockwise" : a === "refilm" ? "camera.fill" : undefined) : undefined}
          onPress={() => onAction(a)}
        />
      ))}
    >
      {frames.length > 0 ? (
        <View style={styles.block}>
          <Text style={[type.sub, styles.caption]}>{fmt(f.frames, { n: frames.length })}</Text>
          <FrameGrid frames={frames} total={frames.length} stateOf={() => "plain"} current={null} />
        </View>
      ) : null}
      {tips ? (
        <View style={[styles.block, styles.tips]}>
          <Text style={type.headline} accessibilityRole="header">{f.tipsTitle}</Text>
          {f.tips.map((tip) => (
            <View key={tip} style={styles.tip}>
              <View style={styles.tipIcon}><SFIcon name="checkmark" size={12} color={colors.white} weight="bold" /></View>
              <Text style={[type.body, styles.flex]}>{tip}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </StatusScreen>
  );
}

const styles = StyleSheet.create({
  block: { marginTop: space.x3 },
  caption: { marginBottom: space.sm },
  tips: { borderRadius: 26, backgroundColor: colors.card, padding: space.xl, gap: space.md },
  tip: { flexDirection: "row", gap: space.md, alignItems: "flex-start" },
  tipIcon: { width: 22, height: 22, borderRadius: 11, marginTop: 1, backgroundColor: colors.ink, alignItems: "center", justifyContent: "center" },
  flex: { flex: 1 },
});
