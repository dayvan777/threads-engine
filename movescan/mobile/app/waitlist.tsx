import ChevronDown from "lucide-react-native/icons/chevron-down";
import ChevronLeft from "lucide-react-native/icons/chevron-left";
import { getLocales } from "expo-localization";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COUNTRIES } from "@/domain/forms";
import { Button } from "~/components/Button";
import { Footer } from "~/components/Footer";
import { Icon } from "~/components/Icon";
import { PrivacyLink } from "~/components/PrivacyLink";
import { Sheet } from "~/components/Sheet";
import { TextField } from "~/components/TextField";
import { SheetHeader } from "~/components/edit/SheetHeader";
import { LaderaumBar } from "~/components/result/LaderaumBar";
import { laderaum } from "~/lib/laderaum";
import { fmt, formatNumber } from "@/lib/i18n";
import { Cancelled } from "~/lib/scanGuard";
import { initialCountry, invalidFields, maskEmail, upcomingMonths, waitlistError, type WaitlistDraft } from "~/lib/waitlist";
import { useScan } from "~/scan/ScanProvider";
import { colors, fonts, radius, space, type } from "~/theme";

const UUID = /^[0-9a-f-]{36}$/;

/**
 * The web's waitlist form (email, country, PLZ for DE, optional month, consent) with the scan id attached,
 * under a one-line recap of the scan it is for. Only what is true today; the confirmation replaces the form.
 */
export default function WaitlistScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, locale, state, joinWaitlist } = useScan();
  const params = useLocalSearchParams<{ scan?: string }>();
  const scanId = typeof params.scan === "string" && UUID.test(params.scan) ? params.scan : undefined;
  const priced = state.k === "done" && !!state.result.priceGuide;

  const [email, setEmail] = useState("");
  const [country, setCountry] = useState(() => initialCountry(priced, getLocales()[0]?.regionCode));
  const [plz, setPlz] = useState("");
  const [month, setMonth] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const [submitted, setSubmitted] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [sendError, setSendError] = useState("");
  const [picking, setPicking] = useState(false);
  const months = useMemo(() => upcomingMonths(new Date()), []);
  const done = state.k === "done" ? state.result : null;
  const bar = useMemo(() => (done ? laderaum(done.items, done.totals) : null), [done]);

  const values: WaitlistDraft = {
    email, country, locale, consent,
    ...(plz ? { plz } : {}), ...(month ? { moveMonth: month } : {}), ...(scanId ? { scanId } : {}),
  };
  const invalid = invalidFields(values);
  const show = (f: string) => invalid.has(f) && (submitted || touched.has(f));
  const blur = (f: string) => () => setTouched((s) => new Set(s).add(f));

  function recapText(totals: { volumeM3: number; helpers: number; crewHours: number }) {
    return fmt(t.app.waitlist.recap, { v: formatNumber(totals.volumeM3, locale), helpers: totals.helpers, hours: formatNumber(totals.crewHours, locale) });
  }

  async function submit() {
    setSubmitted(true);
    if (invalid.size) return;
    setStatus("sending");
    try {
      await joinWaitlist({ ...values, consent: true });
      setStatus("done");
    } catch (e) {
      // The user closed the security check: back to the form, nothing went wrong.
      if (e instanceof Cancelled) return setStatus("idle");
      setSendError(waitlistError(e, t));
      setStatus("error");
    }
  }

  return (
    <View style={styles.screen}>
      <View style={[styles.nav, { paddingTop: insets.top }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.app.waitlist.back}
          onPress={() => router.back()}
          hitSlop={8}
          style={({ pressed }) => [styles.back, pressed && { opacity: 0.6 }]}
        >
          <ChevronLeft size={26} color={colors.text} strokeWidth={1.75} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" automaticallyAdjustKeyboardInsets>
        {done && bar ? (
          <View style={styles.recap} accessible accessibilityLabel={recapText(done.totals)}>
            <Text style={styles.recapText}>
              <Text style={styles.recapVolume}>{formatNumber(done.totals.volumeM3, locale)} m³</Text>
              {" · "}
              {fmt(t.app.share.crewLine, { helpers: done.totals.helpers, hours: formatNumber(done.totals.crewHours, locale) })}
            </Text>
            <View style={styles.recapBar}>
              <LaderaumBar model={bar} t={t} locale={locale} size="mini" animate={false} />
            </View>
          </View>
        ) : null}
        <Text style={type.title} accessibilityRole="header">{country === "DE" ? t.app.waitlist.title : t.result.ctaOther}</Text>
        <Text style={[type.lead, styles.lead]}>{t.app.waitlist.lead}</Text>

        {status === "done" ? (
          <View style={styles.done} accessibilityLiveRegion="polite">
            <Icon name="check" size={22} color={colors.sand} />
            <Text style={[type.body, styles.flex]}>{fmt(t.app.waitlist.done, { email: maskEmail(email) })}</Text>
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
                  accessibilityLabel={`${t.waitlist.country}: ${t.app.countries[country as keyof typeof t.app.countries] ?? country}`}
                  onPress={() => setPicking(true)}
                  style={({ pressed }) => [styles.select, pressed && styles.pressed]}
                >
                  <Text style={styles.selectText} numberOfLines={1}>
                    {t.app.countries[country as keyof typeof t.app.countries] ?? country}
                  </Text>
                  <ChevronDown size={18} color={colors.muted} strokeWidth={1.75} />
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
                  <Pressable
                    key={m.value}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    onPress={() => setMonth(on ? null : m.value)}
                    style={[styles.chip, on && styles.chipOn]}
                  >
                    <Text style={[styles.chipText, on && styles.chipTextOn]}>{t.app.months[m.month]} {m.year}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: consent }}
              onPress={() => {
                setConsent((v) => !v);
                blur("consent")();
              }}
              style={[styles.check, consent && styles.checkOn, show("consent") && styles.checkErr]}
            >
              <View style={[styles.box, consent && styles.boxOn]}>
                {consent ? <Icon name="check" size={16} color={colors.coal950} strokeWidth={2.5} /> : null}
              </View>
              <Text style={[type.body, styles.flex]}>{t.waitlist.consent}</Text>
            </Pressable>
            <Text style={styles.error} accessibilityLiveRegion="polite">
              {show("consent") ? t.errors.consent : status === "error" ? sendError : ""}
            </Text>
            <PrivacyLink label={t.app.privacyLink} locale={locale} />
          </View>
        )}
      </ScrollView>

      <Footer>
        {status === "done" ? (
          <Button label={t.app.waitlist.back} onPress={() => router.back()} />
        ) : (
          <Button label={t.waitlist.submit} busy={status === "sending"} onPress={() => void submit()} />
        )}
      </Footer>

      {picking ? (
        <Sheet onDismiss={() => setPicking(false)} dismissLabel={t.editor.cancel}>
          <SheetHeader title={t.waitlist.country} action={t.editor.cancel} onAction={() => setPicking(false)} />
          <View style={styles.list}>
            {COUNTRIES.map((c) => (
              <Pressable
                key={c}
                accessibilityRole="radio"
                accessibilityState={{ selected: c === country }}
                onPress={() => {
                  setCountry(c);
                  setPicking(false);
                }}
                style={({ pressed }) => [styles.option, pressed && styles.pressed]}
              >
                <Text style={[styles.optionText, c === country && styles.optionOn]}>{t.app.countries[c]}</Text>
                {c === country ? <Icon name="check" size={18} color={colors.sand} /> : null}
              </Pressable>
            ))}
          </View>
        </Sheet>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.coal950 },
  nav: { paddingHorizontal: space.sm },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  content: { paddingHorizontal: space.xl, paddingTop: space.md, paddingBottom: space.x3 },
  lead: { marginTop: space.md },
  recap: { marginBottom: space.x3, paddingBottom: space.lg, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  recapText: { fontFamily: fonts.sans400, fontSize: 16, lineHeight: 22, color: colors.soft, fontVariant: ["tabular-nums"] },
  recapVolume: { fontFamily: fonts.display600, fontSize: 20, color: colors.cream },
  recapBar: { marginTop: space.sm },
  form: { marginTop: space.x3, gap: space.xs },
  cols: { flexDirection: "row", gap: space.md },
  flex: { flex: 1 },
  label: { ...type.ui, color: colors.text, marginBottom: space.sm },
  select: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.coal800,
  },
  selectText: { flex: 1, fontFamily: fonts.sans400, fontSize: 17, color: colors.text },
  pressed: { backgroundColor: colors.coal700 },
  monthsWrap: { marginHorizontal: -space.xl, marginBottom: space.xl },
  months: { gap: space.sm, paddingHorizontal: space.xl },
  chip: { minHeight: 40, justifyContent: "center", paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line },
  chipOn: { borderColor: "rgba(232,189,140,0.6)", backgroundColor: "rgba(232,189,140,0.08)" },
  chipText: { ...type.ui, color: colors.soft },
  chipTextOn: { color: colors.sand },
  check: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.coal800,
  },
  checkOn: { borderColor: "rgba(232,189,140,0.6)" },
  checkErr: { borderColor: colors.danger },
  box: {
    width: 22,
    height: 22,
    marginTop: 1,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  boxOn: { backgroundColor: colors.sand, borderColor: colors.sand },
  error: { ...type.label, color: colors.danger, minHeight: 20, marginTop: space.xs },
  done: { marginTop: space.x3, flexDirection: "row", gap: space.md, padding: space.lg, borderRadius: radius.lg, backgroundColor: colors.coal800 },
  list: { borderRadius: radius.lg, backgroundColor: colors.coal800, overflow: "hidden" },
  option: { flexDirection: "row", alignItems: "center", minHeight: 50, paddingHorizontal: space.lg, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  optionText: { flex: 1, fontFamily: fonts.sans400, fontSize: 17, color: colors.text },
  optionOn: { color: colors.sand },
});
