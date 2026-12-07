import { useRouter } from "expo-router";
import { useMemo, useState, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  FIELD_ORDER, MAX_FLOOR, NoConsentError, addDaysIso, emptyDraft, floorText, requestErrorText, requestErrors, todayBerlin,
  type AddressDraft, type FieldKey, type RequestDraft,
} from "@/client/festpreis";
import { consentTextFor } from "@/domain/consent";
import { fmt } from "@/lib/i18n";
import { Checkbox } from "~/components/Checkbox";
import { TextField } from "~/components/TextField";
import { ApiError } from "~/lib/api";
import { Cancelled } from "~/lib/scanGuard";
import { useFestpreis } from "~/scan/FestpreisProvider";
import { useScan } from "~/scan/ScanProvider";
import { colors, fonts, space, type } from "~/theme";
import { Button } from "~/ui/Button";
import { DateField } from "~/ui/DateField";
import { haptics } from "~/ui/haptics";
import { SheetScreen } from "~/ui/SheetScreen";
import { Stepper } from "~/ui/Stepper";
import { Switch } from "~/ui/Switch";

/**
 * "Festpreise anfragen": both addresses (street, PLZ, floor, lift, parking zone), the moving window, boxes, contact and
 * the consent text word for word. Checked like the server checks; a refusal is shown calmly above the button.
 */
export default function AnfragenScreen() {
  const router = useRouter();
  const { state } = useScan();
  const { ft, request, consentLocale, initialDraft } = useFestpreis();
  const f = ft.form;
  const today = useMemo(() => todayBerlin(new Date()), []);
  const maxDay = addDaysIso(today, 365);
  // asking again: the last request's addresses and window; contact and consent always start empty
  const [d, setD] = useState<RequestDraft>(() => initialDraft(today) ?? emptyDraft(today));
  const [touched, setTouched] = useState<Set<FieldKey>>(new Set());
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [serverError, setServerError] = useState("");
  const boxes = state.k === "done" ? state.result.totals.boxes : 0;

  const errors = requestErrors(d, today);
  const show = (k: FieldKey) => (submitted || touched.has(k)) && errors[k] ? f.errors[errors[k]!] : undefined;
  const blur = (k: FieldKey) => () => setTouched((s) => new Set(s).add(k));
  const set = (patch: Partial<RequestDraft>) => {
    setServerError("");
    setD((v) => ({ ...v, ...patch }));
  };
  const setAddr = (side: "from" | "to", patch: Partial<AddressDraft>) => {
    setServerError("");
    setD((v) => ({ ...v, [side]: { ...v[side], ...patch } }));
  };

  async function submit() {
    setSubmitted(true);
    if (FIELD_ORDER.some((k) => errors[k])) return;
    setSending(true);
    setServerError("");
    try {
      await request(d);
      haptics.success();
      router.back();
    } catch (e) {
      if (e instanceof Cancelled) return;
      setServerError(requestErrorText(e instanceof NoConsentError ? "consent" : e instanceof ApiError ? e.code : "server", f.server));
    } finally {
      setSending(false);
    }
  }

  const address = (side: "from" | "to") => {
    const a = d[side];
    return (
      <Section title={side === "from" ? f.from : f.to}>
        <View style={styles.pair}>
          <View style={styles.flex}>
            <TextField label={f.street} value={a.street} maxLength={120} autoComplete="street-address" textContentType="streetAddressLine1"
              onChangeText={(street) => setAddr(side, { street })} onBlur={blur(`${side}.street`)} error={show(`${side}.street`)} />
          </View>
          <View style={styles.plz}>
            <TextField label={f.plz} value={a.plz} maxLength={5} keyboardType="number-pad" textContentType="postalCode" autoComplete="postal-code"
              onChangeText={(plz) => setAddr(side, { plz: plz.replace(/\D/g, "") })} onBlur={blur(`${side}.plz`)} error={show(`${side}.plz`)} />
          </View>
        </View>
        <View style={styles.card}>
          <Row label={f.floor}>
            <Text style={styles.value}>{floorText(a, ft.floor, false)}</Text>
            <Stepper value={a.floor} min={0} max={MAX_FLOOR} label={`${f.floor} ${side === "from" ? f.from : f.to}`} onChange={(floor) => setAddr(side, { floor })} />
          </Row>
          <Row label={f.elevator} sep>
            <Switch value={a.elevator} label={f.elevator} onChange={(elevator) => setAddr(side, { elevator })} />
          </Row>
          <Row label={f.parking} sep>
            <Switch value={a.parkingPermit} label={f.parking} onChange={(parkingPermit) => setAddr(side, { parkingPermit })} />
          </Row>
        </View>
      </Section>
    );
  };

  const dateError = show("earliest") ?? show("latest");

  return (
    <SheetScreen
      title={f.title}
      closeLabel={f.close}
      onClose={() => router.back()}
      size="large"
      footer={
        <View style={styles.footer}>
          {serverError ? <Text style={styles.serverError} accessibilityRole="alert">{serverError}</Text> : null}
          <Button label={f.submit} onPress={submit} busy={sending} />
        </View>
      }
    >
      {address("from")}
      {address("to")}

      <Section title={f.window}>
        <View style={styles.card}>
          <Row label={f.earliest}>
            <DateField value={d.earliest} min={today} max={maxDay} label={f.earliest} onChange={(earliest) => {
              setTouched((s) => new Set(s).add("earliest"));
              set({ earliest, ...(d.latest < earliest ? { latest: earliest } : {}) });
            }} />
          </Row>
          <Row label={f.latest} sep>
            <DateField value={d.latest} min={d.earliest || today} max={maxDay} label={f.latest} onChange={(latest) => {
              setTouched((s) => new Set(s).add("latest"));
              set({ latest });
            }} />
          </Row>
        </View>
        {dateError ? <Text style={styles.error} accessibilityLiveRegion="polite">{dateError}</Text> : null}
      </Section>

      <View style={styles.card}>
        <Row label={f.boxes} sub={boxes > 0 ? fmt(f.boxesNote, { n: boxes }) : undefined}>
          <Switch value={d.wantsBoxes} label={f.boxes} onChange={(wantsBoxes) => set({ wantsBoxes })} />
        </Row>
      </View>

      <Section title={f.contact}>
        <View>
          <TextField label={f.name} value={d.name} maxLength={80} autoComplete="name" textContentType="name"
            onChangeText={(name) => set({ name })} onBlur={blur("name")} error={show("name")} />
          <TextField label={f.phone} value={d.phone} maxLength={30} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber"
            onChangeText={(phone) => set({ phone })} onBlur={blur("phone")} error={show("phone")} />
          <TextField label={f.email} value={d.email} maxLength={254} keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
            autoComplete="email" textContentType="emailAddress" onChangeText={(email) => set({ email })} onBlur={blur("email")} error={show("email")} />
        </View>
        <Text style={[type.sub, styles.note]}>{f.contactNote}</Text>
      </Section>

      <View style={styles.consent}>
        <Checkbox checked={d.consent} label={consentTextFor(consentLocale)} error={!!show("consent")} onChange={(consent) => set({ consent })} />
        {show("consent") ? <Text style={styles.error} accessibilityLiveRegion="polite">{show("consent")}</Text> : null}
      </View>
    </SheetScreen>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle} accessibilityRole="header">{title}</Text>
      {children}
    </View>
  );
}

function Row({ label, sub, sep, children }: { label: string; sub?: string; sep?: boolean; children: ReactNode }) {
  return (
    <View style={[styles.row, sep && styles.sep]}>
      <View style={styles.flex}>
        <Text style={type.body}>{label}</Text>
        {sub ? <Text style={type.sub}>{sub}</Text> : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  note: { marginHorizontal: 4 },
  sectionTitle: { fontFamily: fonts.display700, fontSize: 22, lineHeight: 27, letterSpacing: -0.44, color: colors.ink, marginLeft: 4, marginTop: 4 },
  pair: { flexDirection: "row", gap: 10 },
  flex: { flex: 1 },
  plz: { width: 104 },
  card: { borderRadius: 26, backgroundColor: colors.card, paddingLeft: space.lg },
  row: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 12, paddingRight: space.lg, paddingVertical: 8 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.sep },
  value: { fontFamily: fonts.sans500, fontSize: 17, color: colors.ink2, fontVariant: ["tabular-nums"] },
  error: { fontFamily: fonts.sans500, fontSize: 15, lineHeight: 20, color: colors.red, marginLeft: 4 },
  consent: { gap: 6, marginBottom: space.lg },
  footer: { gap: 10 },
  serverError: { fontFamily: fonts.sans500, fontSize: 15, lineHeight: 20, color: colors.ink, textAlign: "center" },
});
