import { getLocales } from "expo-localization";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { COUNTRIES } from "@/domain/forms";
import { fmt, formatNumber } from "@/lib/i18n";
import { Checkbox } from "~/components/Checkbox";
import { PrivacyLink } from "~/components/PrivacyLink";
import { TextField } from "~/components/TextField";
import { crewText } from "~/lib/crew";
import { laderaum } from "~/lib/laderaum";
import { Cancelled } from "~/lib/scanGuard";
import { initialCountry, invalidFields, maskEmail, upcomingMonths, waitlistError, type WaitlistDraft } from "~/lib/waitlist";
import { useDraft } from "~/scan/DraftProvider";
import { usePlan } from "~/scan/PlanProvider";
import { useScan } from "~/scan/ScanProvider";
import { colors, fonts, space, tabular, type } from "~/theme";
import { Button } from "~/ui/Button";
import { showActions } from "~/ui/dialogs";
import { LoadBar } from "~/ui/LoadBar";
import { ObjectImage } from "~/ui/ObjectImage";
import { SFIcon } from "~/ui/SFIcon";
import { TabHeader } from "~/ui/TabHeader";
import { tabBarSpace } from "~/ui/tabBarSpace";

/**
 * Helpers: the web's waitlist form (email, country, PLZ for DE, optional month, consent) with this scan attached,
 * under a recap of the move it is for. Only what is true today: we are not live yet, so it is a waitlist.
 */
export default function HelferScreen() {
  const { t, locale, state, joinWaitlist } = useScan();
  const { items, totals } = useDraft();
  const { notes, update } = usePlan();
  const scanId = state.k === "done" ? state.scan.scanId : undefined;
  const priced = state.k === "done" && !!state.result.priceGuide;
  const w = t.app.waitlist;

  const [email, setEmail] = useState("");
  const [country, setCountry] = useState(() => initialCountry(priced, getLocales()[0]?.regionCode));
  const [plz, setPlz] = useState("");
  const [month, setMonth] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const [submitted, setSubmitted] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [sendError, setSendError] = useState("");
  const months = useMemo(() => upcomingMonths(new Date()), []);
  const load = useMemo(() => laderaum(items, totals), [items, totals]);

  const values: WaitlistDraft = {
    email, country, locale, consent,
    ...(plz ? { plz } : {}), ...(month ? { moveMonth: month } : {}), ...(scanId ? { scanId } : {}),
  };
  const invalid = invalidFields(values);
  const show = (f: string) => invalid.has(f) && (submitted || touched.has(f));
  const blur = (f: string) => () => setTouched((s) => new Set(s).add(f));
  const countryName = (c: string) => t.app.countries[c as keyof typeof t.app.countries] ?? c;

  async function submit() {
    setSubmitted(true);
    if (invalid.size) return;
    setStatus("sending");
    try {
      await joinWaitlist({ ...values, consent: true });
      update({ joined: true });
      setStatus("done");
    } catch (e) {
      // The user closed the security check: back to the form, nothing went wrong.
      if (e instanceof Cancelled) return setStatus("idle");
      setSendError(waitlistError(e, t));
      setStatus("error");
    }
  }

  const joined = status === "done" || notes.joined;

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive" automaticallyAdjustKeyboardInsets>
      <TabHeader title={t.app.helfer.title} />

      {state.k === "done" ? (
        <View style={styles.recap} accessible accessibilityLabel={fmt(w.recap, { v: formatNumber(totals.volumeM3, locale), crew: crewText(t, totals, locale) })}>
          <View style={styles.recapRow}>
            <View style={styles.flex}>
              <Text style={styles.recapVolume}>{formatNumber(totals.volumeM3, locale)} m³</Text>
              <Text style={type.sub}>{crewText(t, totals, locale)}</Text>
            </View>
            <ObjectImage name="gloves" width={64} />
          </View>
          <View style={styles.recapBar}>
            <LoadBar model={load} height={10} />
          </View>
        </View>
      ) : null}

      <View style={styles.body}>
        <Text style={type.section} accessibilityRole="header">{country === "DE" ? w.title : t.result.ctaOther}</Text>
        <Text style={[type.lead, styles.lead]}>{w.lead}</Text>

        {joined ? (
          <View style={styles.done} accessibilityLiveRegion="polite">
            <View style={styles.doneIcon}><SFIcon name="checkmark" size={18} color={colors.white} weight="bold" /></View>
            <Text style={[type.body, styles.flex]}>
              {status === "done" ? fmt(w.done, { email: maskEmail(email) }) : t.app.mein.plan.helpersDone}
            </Text>
          </View>
        ) : (
          <View style={styles.form}>
            <TextField
              label={t.waitlist.email}
              value={email}
              onChangeText={setEmail}
              onBlur={blur("email")}
              error={show("email") && t.errors.email}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
            />
            <View style={styles.cols}>
              <View style={styles.flex}>
                <Text style={styles.label}>{t.waitlist.country}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${t.waitlist.country}: ${countryName(country)}`}
                  onPress={() =>
                    showActions({
                      title: t.waitlist.country,
                      cancel: t.editor.cancel,
                      actions: COUNTRIES.map((c) => ({ label: countryName(c), onPress: () => setCountry(c) })),
                    })
                  }
                  style={({ pressed }) => [styles.select, pressed && styles.pressed]}
                >
                  <Text style={styles.selectText} numberOfLines={1}>{countryName(country)}</Text>
                  <SFIcon name="chevron.right" size={13} color={colors.chevron} weight="bold" style={styles.down} />
                </Pressable>
              </View>
              <View style={styles.flex}>
                <TextField
                  label={t.waitlist.plz}
                  value={plz}
                  onChangeText={(v) => setPlz(v.replace(/\D/g, "").slice(0, 5))}
                  onBlur={blur("plz")}
                  error={show("plz") && t.errors.plz}
                  placeholder={t.waitlist.plzHint}
                  keyboardType="number-pad"
                  autoComplete="postal-code"
                  textContentType="postalCode"
                  maxLength={5}
                />
              </View>
            </View>

            <Text style={styles.label}>{t.waitlist.month}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.months} style={styles.monthsWrap}>
              {months.map((m) => {
                const on = month === m.value;
                return (
                  <Pressable key={m.value} accessibilityRole="radio" accessibilityState={{ selected: on }}
                    onPress={() => setMonth(on ? null : m.value)} style={[styles.chip, on && styles.chipOn]}>
                    <Text style={[styles.chipText, on && styles.chipTextOn]}>{t.app.months[m.month]} {m.year}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Checkbox
              checked={consent}
              label={t.waitlist.consent}
              error={show("consent")}
              onChange={(v) => {
                setConsent(v);
                blur("consent")();
              }}
            />
            <Text style={styles.error} accessibilityLiveRegion="polite">
              {show("consent") ? t.errors.consent : status === "error" ? sendError : ""}
            </Text>
            <Button label={t.waitlist.submit} busy={status === "sending"} onPress={() => void submit()} />
            <PrivacyLink label={t.app.privacyLink} locale={locale} style={styles.privacy} />
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: tabBarSpace },
  flex: { flex: 1 },
  recap: { marginTop: 18, marginHorizontal: space.lg, padding: 18, paddingTop: 16, borderRadius: 26, backgroundColor: colors.card },
  recapRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  recapVolume: { fontFamily: fonts.display700, fontSize: 30, lineHeight: 34, letterSpacing: -0.8, color: colors.ink, fontVariant: tabular },
  recapBar: { marginTop: 12 },
  body: { marginTop: 26, paddingHorizontal: space.xl },
  lead: { marginTop: 6 },
  form: { marginTop: 22, gap: 4 },
  cols: { flexDirection: "row", gap: space.md },
  label: { fontFamily: fonts.sans500, fontSize: 15, lineHeight: 20, color: colors.ink2, marginBottom: 6, marginLeft: 4 },
  select: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: space.lg, borderRadius: 16, backgroundColor: colors.card },
  down: { transform: [{ rotate: "90deg" }] },
  pressed: { backgroundColor: "#F8F7F5" },
  selectText: { flex: 1, fontFamily: fonts.sans400, fontSize: 17, color: colors.ink },
  monthsWrap: { marginHorizontal: -space.xl, marginBottom: 18 },
  months: { gap: 8, paddingHorizontal: space.xl },
  chip: { height: 36, justifyContent: "center", paddingHorizontal: 14, borderRadius: 18, backgroundColor: colors.card },
  chipOn: { backgroundColor: colors.ink },
  chipText: { fontFamily: fonts.sans500, fontSize: 15, color: colors.ink },
  chipTextOn: { color: colors.white },
  error: { fontFamily: fonts.sans500, fontSize: 13, lineHeight: 17, color: colors.red, minHeight: 18, marginTop: 4, marginBottom: 8, marginLeft: 4 },
  privacy: { alignSelf: "center", marginTop: 4 },
  done: { marginTop: 20, flexDirection: "row", gap: 12, alignItems: "center", padding: 16, borderRadius: 20, backgroundColor: colors.card },
  doneIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.ink, alignItems: "center", justifyContent: "center" },
});
