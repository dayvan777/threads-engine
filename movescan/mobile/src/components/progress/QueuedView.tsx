import Clock from "lucide-react-native/icons/clock";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import type { Dict } from "@/lib/i18n";
import { Button } from "~/components/Button";
import { Footer } from "~/components/Footer";
import { Icon } from "~/components/Icon";
import { TextField } from "~/components/TextField";
import { TopBar } from "~/components/TopBar";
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
    <View style={styles.screen}>
      <TopBar brand={t.brand} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
        <Clock size={40} color={colors.muted} strokeWidth={1.75} style={styles.icon} />
        <Text style={[type.title, styles.title]} accessibilityRole="header">{t.scan.queuedTitle}</Text>
        <Text style={[type.lead, styles.lead]}>{t.scan.queuedText}</Text>

        {state === "done" ? (
          <View style={styles.saved} accessibilityLiveRegion="polite">
            <Icon name="check" size={22} color={colors.sand} />
            <Text style={[type.body, styles.flex]}>{t.scan.emailSaved}</Text>
          </View>
        ) : (
          <View style={styles.form}>
            <TextField
              label={t.scan.emailLabel}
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
      </ScrollView>
      <Footer>
        <Button variant="text" label={t.scan.newScan} onPress={onNewScan} />
      </Footer>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.coal950 },
  content: { flexGrow: 1, paddingHorizontal: space.xl, paddingBottom: space.x3 },
  icon: { marginTop: space.x4 },
  title: { marginTop: space.lg },
  lead: { marginTop: space.md },
  form: { marginTop: space.x3, gap: space.xs },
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
