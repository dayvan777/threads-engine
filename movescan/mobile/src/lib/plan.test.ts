import { daysUntil, parsePlanNotes, planSteps, scanDay, type PlanNotes } from "./plan";

const now = new Date(2026, 11, 6, 15, 0); // Sa., 6. Dez. 2026, 15:00 local
const notes = (o: Partial<PlanNotes> = {}): PlanNotes => ({ scannedAt: now.getTime() - 3600_000, checked: false, joined: false, movingDay: null, ...o });

describe("planSteps", () => {
  it("starts with the scan done and the next steps open", () => {
    const steps = planSteps({ notes: notes(), rooms: 4, uncertain: 3, now });
    expect(steps.map((s) => [s.key, s.state])).toEqual([
      ["scanned", "done"],
      ["check", "todo"],
      ["helpers", "todo"],
      ["day", "todo"],
    ]);
    expect(steps[1]).toMatchObject({ uncertain: 3 });
    expect(steps[0]).toMatchObject({ rooms: 4 });
  });

  it("ticks the check only when nothing is unsure and the user has gone through the list", () => {
    expect(planSteps({ notes: notes({ checked: true }), rooms: 4, uncertain: 1, now })[1]!.state).toBe("todo");
    expect(planSteps({ notes: notes({ checked: false }), rooms: 4, uncertain: 0, now })[1]!.state).toBe("todo");
    expect(planSteps({ notes: notes({ checked: true }), rooms: 4, uncertain: 0, now })[1]!.state).toBe("done");
  });

  it("ticks helpers once the user is on the waitlist", () => {
    expect(planSteps({ notes: notes({ joined: true }), rooms: 1, uncertain: 0, now })[2]!.state).toBe("done");
  });

  it("shows the moving day with the days left, and as done once it has passed", () => {
    const set = planSteps({ notes: notes({ movingDay: "2026-12-29" }), rooms: 1, uncertain: 0, now })[3]!;
    expect(set).toMatchObject({ state: "set", date: "2026-12-29", daysLeft: 23 });
    const today = planSteps({ notes: notes({ movingDay: "2026-12-06" }), rooms: 1, uncertain: 0, now })[3]!;
    expect(today).toMatchObject({ state: "set", daysLeft: 0 });
    expect(planSteps({ notes: notes({ movingDay: "2026-12-01" }), rooms: 1, uncertain: 0, now })[3]!.state).toBe("done");
  });
});

describe("daysUntil", () => {
  it("counts calendar days, independent of the time of day", () => {
    expect(daysUntil("2026-12-07", new Date(2026, 11, 6, 23, 59))).toBe(1);
    expect(daysUntil("2026-12-06", new Date(2026, 11, 6, 0, 1))).toBe(0);
    expect(daysUntil("2027-01-06", now)).toBe(31);
  });
});

describe("scanDay", () => {
  it("says today or yesterday with the time, else the date", () => {
    expect(scanDay(new Date(2026, 11, 6, 14, 32).getTime(), now, "de")).toEqual({ day: "today", time: "14:32", date: "6. Dez." });
    expect(scanDay(new Date(2026, 11, 5, 9, 5).getTime(), now, "de")).toMatchObject({ day: "yesterday", time: "09:05" });
    expect(scanDay(new Date(2026, 10, 20, 9, 5).getTime(), now, "en")).toMatchObject({ day: "date", date: "20 Nov" });
  });
});

describe("parsePlanNotes", () => {
  it("reads what was saved and falls back to an empty plan on anything else", () => {
    const n = notes({ movingDay: "2027-03-14", joined: true });
    expect(parsePlanNotes(JSON.stringify(n))).toEqual(n);
    expect(parsePlanNotes(null)).toEqual({ scannedAt: null, checked: false, joined: false, movingDay: null });
    expect(parsePlanNotes("{oops")).toEqual({ scannedAt: null, checked: false, joined: false, movingDay: null });
    expect(parsePlanNotes(JSON.stringify({ movingDay: "14.03.2027", checked: "yes" }))).toEqual({ scannedAt: null, checked: false, joined: false, movingDay: null });
  });
});
