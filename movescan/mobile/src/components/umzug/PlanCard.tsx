import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Locale } from "@/domain/funFacts";
import { fmt, type Dict } from "@/lib/i18n";
import { plural } from "~/lib/crew";
import { formatDay, scanDay, type PlanStep } from "~/lib/plan";
import { colors, fonts, type } from "~/theme";
import { ObjectImage } from "~/ui/ObjectImage";
import { SFIcon } from "~/ui/SFIcon";

type Handlers = { check: () => void; helpers: () => void; day: () => void };

/**
 * "Bis zum Umzug": the scan (done), checking the inventory, finding helpers, the moving day. A done step shows a
 * black check; open steps show their object. Only the inventory check has a button; the others open on tap.
 */
export function PlanCard({ steps, t, locale, now, on, dayBooked }: {
  steps: PlanStep[];
  t: Dict;
  locale: Locale;
  now: Date;
  on: Handlers;
  /** Set once a Festpreis is booked ("Gebucht bei …"): the day comes from the booking and is not edited here. */
  dayBooked?: string;
}) {
  const p = t.app.mein.plan;
  return (
    <View style={styles.card}>
      <View style={styles.line} />
      {steps.map((s) => {
        switch (s.key) {
          case "scanned": {
            const when = s.at ? scanDay(s.at, now, locale) : null;
            const day = !when ? null : when.day === "date" ? when.date : p.day[when.day];
            const rooms = fmt(plural(p.rooms, s.rooms), { n: s.rooms });
            return <Step key={s.key} done title={p.scanned} sub={day ? `${day}, ${rooms}` : rooms} />;
          }
          case "check":
            return (
              <Step
                key={s.key}
                done={s.state === "done"}
                icon="tools"
                title={p.check}
                sub={s.uncertain > 0 ? fmt(plural(p.unsure, s.uncertain), { n: s.uncertain }) : s.state === "done" ? p.checked : p.look}
                cta={s.state === "todo" ? p.checkCta : undefined}
                onPress={on.check}
              />
            );
          case "helpers":
            return (
              <Step key={s.key} done={s.state === "done"} icon="gloves" title={p.helpers}
                sub={s.state === "done" ? p.helpersDone : p.helpersSub} onPress={on.helpers} />
            );
          case "day": {
            const left = s.daysLeft === null ? "" : s.daysLeft < 0 ? p.past : s.daysLeft === 0 ? p.left.zero : s.daysLeft === 1 ? p.left.one : fmt(p.left.other, { n: s.daysLeft });
            return (
              <Step key={s.key} done={s.state === "done"} icon="van-empty" title={p.moveDay}
                sub={s.date ? `${formatDay(s.date, locale)} · ${dayBooked ?? left}` : p.moveDaySub} onPress={on.day} />
            );
          }
        }
      })}
    </View>
  );
}

function Step({ done, icon, title, sub, cta, onPress }: {
  done?: boolean;
  icon?: "tools" | "gloves" | "van-empty";
  title: string;
  sub: string;
  cta?: string;
  onPress?: () => void;
}) {
  const body = (
    <>
      <View style={[styles.icon, done && styles.iconDone]}>
        {done ? <SFIcon name="checkmark" size={20} color={colors.white} weight="bold" /> : icon ? <ObjectImage name={icon} width={38} height={38} /> : null}
      </View>
      <View style={styles.text}>
        <Text style={type.bodyMedium}>{title}</Text>
        <Text style={type.rowSub}>{sub}</Text>
      </View>
      {cta ? (
        <View style={styles.cta}>
          <Text style={styles.ctaText}>{cta}</Text>
        </View>
      ) : onPress ? (
        <SFIcon name="chevron.right" size={13} color={colors.chevron} weight="bold" />
      ) : null}
    </>
  );
  if (!onPress) return <View style={styles.step} accessible accessibilityLabel={`${title}, ${sub}`}>{body}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${title}, ${sub}`} accessibilityState={{ checked: !!done }} onPress={onPress}
      style={({ pressed }) => [styles.step, pressed && styles.pressed]}>
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 26, paddingVertical: 4, overflow: "hidden" },
  line: { position: "absolute", left: 37, top: 30, bottom: 30, width: 2, backgroundColor: colors.stepLine },
  step: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, paddingHorizontal: 16, minHeight: 64 },
  pressed: { backgroundColor: "#F8F7F5" },
  icon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.stepBg, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  iconDone: { backgroundColor: colors.ink },
  text: { flex: 1 },
  cta: { height: 32, paddingHorizontal: 14, borderRadius: 16, backgroundColor: colors.ink, justifyContent: "center" },
  ctaText: { fontFamily: fonts.sans600, fontSize: 15, color: colors.white },
});
