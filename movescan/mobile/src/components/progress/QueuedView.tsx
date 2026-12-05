import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { Dict } from "@/lib/i18n";
import { Button } from "~/components/Button";
import { Icon } from "~/components/Icon";
import { TextField } from "~/components/TextField";
import { StatusScreen } from "~/components/progress/StatusScreen";
import { colors, radius, space, type } from "~/theme";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The web's QueuedEmailForm: the scan waits in the queue, the result can come by email. */
export function QueuedView({ t, onSubmit, onNewScan }: { t: Dict; onSubmit: (email: string) => Promise<void>; onNewScan: () => void }) {
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const invalid = !EMAIL.test(email.trim());
  const error = touched && invalid ? t.errors.email : state === "error" ? t.errors.generic : "";

  async function submit() {
    setTouched(true);
    if (invalid) return;
    setState("sending");
    try {
      await onSubmit(email.trim());
      setState("done");
    } catch {
      setState("error");
    }
  }

  return (
    <StatusScreen
      title={t.scan.queuedTitle}
      body={t.scan.queuedText}
      footer={<Button variant="text" label={t.scan.newScan} labelStyle={styles.secondary} onPress={onNewScan} />}
    >
      {state === "done" ? (
        <View style={styles.saved} accessibilityLiveRegion="polite">
          <Icon name="check" size={22} color={colors.sand} />
          <Text style={[type.body, styles.flex]}>{t.scan.emailSaved}</Text>
        </View>
      ) : (
        <View style={styles.form}>
          <TextField
            label={t.app.queued.emailLabel}
            value={email}
            onChangeText={(v) => {
              setEmail(v);
              if (state === "error") setState("idle");
            }}
            onBlur={() => setTouched(true)}
            onSubmitEditing={() => void submit()}
            error={error}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="send"
          />
          <Button label={t.scan.emailCta} onPress={() => void submit()} busy={state === "sending"} />
        </View>
      )}
    </StatusScreen>
  );
}

const styles = StyleSheet.create({
  form: { marginTop: space.x3, gap: space.xs },
  secondary: { color: colors.cream },
  saved: {
    marginTop: space.x3,
    flexDirection: "row",
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.coal800,
  },
  flex: { flex: 1 },
});
