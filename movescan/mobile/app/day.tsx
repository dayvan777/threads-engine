import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { planDayText } from "@/client/festpreis";
import { isoDay } from "~/lib/plan";
import { useFestpreis } from "~/scan/FestpreisProvider";
import { usePlan } from "~/scan/PlanProvider";
import { useScan } from "~/scan/ScanProvider";
import { colors, type } from "~/theme";
import { Button } from "~/ui/Button";
import { DayPicker } from "~/ui/DayPicker";
import { SheetScreen } from "~/ui/SheetScreen";

/** The moving day for "Bis zum Umzug": the system calendar; kept on this phone only. */
export default function DayScreen() {
  const router = useRouter();
  const { t } = useScan();
  const { notes, update } = usePlan();
  const { ft, booked } = useFestpreis();
  // a booking (asked for or confirmed) owns the day; one the firm cancelled does not
  const bookedLine = planDayText(booked, ft.booked);
  const [day, setDay] = useState(() => {
    if (!notes.movingDay) return new Date();
    const [y, m, d] = notes.movingDay.split("-").map(Number) as [number, number, number];
    return new Date(y, m - 1, d);
  });
  const c = t.app.day;
  return (
    <SheetScreen
      title={c.title}
      closeLabel={c.close}
      onClose={() => router.back()}
      footer={
        // Booked with a firm: the day is the booking's and cannot be changed or cleared here.
        bookedLine ? (
          <Text style={[type.sub, styles.booked]}>{bookedLine}</Text>
        ) : (
          <View style={styles.actions}>
            <Button label={c.save} onPress={() => { update({ movingDay: isoDay(day) }); router.back(); }} />
            {notes.movingDay ? <Button variant="plain" label={c.clear} onPress={() => { update({ movingDay: null }); router.back(); }} /> : null}
          </View>
        )
      }
    >
      <View style={styles.card}>
        <DayPicker value={day} onChange={setDay} />
      </View>
    </SheetScreen>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 26, backgroundColor: colors.card, padding: 8 },
  actions: { gap: 4 },
  booked: { textAlign: "center", paddingVertical: 12 },
});
