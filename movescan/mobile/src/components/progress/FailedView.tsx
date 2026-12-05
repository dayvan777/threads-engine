import RotateCcw from "lucide-react-native/icons/rotate-ccw";
import { StyleSheet, Text, View } from "react-native";
import { fmt, type Dict } from "@/lib/i18n";
import { Button } from "~/components/Button";
import { Filmstrip } from "~/components/progress/Filmstrip";
import { StatusScreen } from "~/components/progress/StatusScreen";
import { failureActions, failureView, type FailAction } from "~/lib/failure";
import { pickKeyframes, type Frame } from "~/lib/progress";
import { colors, fonts, space } from "~/theme";

const SHOWN = 12;

/**
 * What went wrong for this code, with the user's own frames when they are still here (no per-frame verdicts:
 * we cannot tell which frame was too dark). Content failures get two filming tips; the buttons depend on what
 * can help (see failureActions).
 */
export function FailedView({ t, code, frames, onAction }: { t: Dict; code: string; frames: Frame[]; onAction: (a: FailAction) => void }) {
  const { text } = failureView(code, t);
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
          variant={i === 0 ? "primary" : "text"}
          label={label[a]}
          labelStyle={i > 0 ? styles.secondary : undefined}
          icon={a === "retry" && i === 0 ? <RotateCcw size={20} color={colors.black} strokeWidth={2} /> : undefined}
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
        <View style={styles.block}>
          <Text style={styles.tipsTitle} accessibilityRole="header">{f.tipsTitle}</Text>
          {f.tips.map((tip, i) => (
            <View key={tip} style={[styles.tip, i > 0 && styles.divider]}>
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
  caption: { marginBottom: space.sm, fontFamily: fonts.sans400, fontSize: 14, lineHeight: 19, color: colors.muted },
  tipsTitle: { fontFamily: fonts.display600, fontSize: 20, lineHeight: 24, letterSpacing: -0.4, color: colors.cream },
  tip: { paddingVertical: space.md },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  tipText: { fontFamily: fonts.sans400, fontSize: 16, lineHeight: 22, color: colors.soft },
  secondary: { color: colors.cream },
});
