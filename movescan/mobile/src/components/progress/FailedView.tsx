import RotateCcw from "lucide-react-native/icons/rotate-ccw";
import { StyleSheet, Text, View } from "react-native";
import { fmt, type Dict } from "@/lib/i18n";
import { Button } from "~/components/Button";
import { Icon } from "~/components/Icon";
import { Filmstrip } from "~/components/progress/Filmstrip";
import { StatusScreen } from "~/components/progress/StatusScreen";
import { failureActions, failureText, type FailAction } from "~/lib/failure";
import { pickKeyframes, type Frame } from "~/lib/progress";
import { colors, fonts, space } from "~/theme";

const SHOWN = 12;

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
  const shown = pickKeyframes(frames.length, SHOWN).map((i) => frames[i]!);

  return (
    <StatusScreen
      title={t.scan.failedTitle}
      body={text}
      bodyRole="alert"
      footer={actions.map((a, i) => (
        <Button
          key={a}
          variant={i === 0 ? "primary" : "secondary"}
          label={label[a]}
          icon={a === "retry" && i === 0 ? <RotateCcw size={20} color={colors.white} strokeWidth={2.4} /> : undefined}
          onPress={() => onAction(a)}
        />
      ))}
    >
      {shown.length > 0 ? (
        <View style={styles.block}>
          <Text style={styles.caption}>{fmt(f.frames, { n: frames.length })}</Text>
          <Filmstrip frames={shown} filled={shown.length} />
        </View>
      ) : null}
      {tips ? (
        <View style={[styles.block, styles.tips]}>
          <Text style={styles.tipsTitle} accessibilityRole="header">{f.tipsTitle}</Text>
          {f.tips.map((tip) => (
            <View key={tip} style={styles.tip}>
              <View style={styles.tipIcon}><Icon name="check" size={16} strokeWidth={3} /></View>
              <Text style={styles.tipText}>{tip}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </StatusScreen>
  );
}

const styles = StyleSheet.create({
  block: { marginTop: space.x3 },
  caption: { marginBottom: space.sm, fontFamily: fonts.sans600, fontSize: 15, lineHeight: 20, color: colors.inkSoft },
  tips: { borderRadius: 24, backgroundColor: colors.yellow, padding: space.xl, gap: space.md },
  tipsTitle: { fontFamily: fonts.display800, fontSize: 21, lineHeight: 25, letterSpacing: -0.4, color: colors.ink },
  tip: { flexDirection: "row", gap: space.md, alignItems: "flex-start" },
  tipIcon: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  tipText: { flex: 1, fontFamily: fonts.sans600, fontSize: 16, lineHeight: 22, color: colors.ink },
});
