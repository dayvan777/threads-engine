import { getDictionary } from "@/lib/i18n";
import { crewText, effortText, helpersText } from "~/lib/crew";

const de = getDictionary("de");
const en = getDictionary("en");

test("helpers are counted with the right plural", () => {
  expect(helpersText(de, 1)).toBe("1 Helfer");
  expect(helpersText(de, 3)).toBe("3 Helfer");
  expect(helpersText(en, 1)).toBe("1 helper");
  expect(helpersText(en, 2)).toBe("2 helpers");
});

test("the effort line says 1 Stunde / 1 hour in the singular", () => {
  expect(effortText(de, { helpers: 3, crewHours: 3.5 }, "de")).toBe("3 Helfer · etwa 3,5 Stunden");
  expect(effortText(de, { helpers: 1, crewHours: 1 }, "de")).toBe("1 Helfer · etwa 1 Stunde");
  expect(effortText(en, { helpers: 1, crewHours: 1 }, "en")).toBe("1 helper · about 1 hour");
  expect(effortText(en, { helpers: 2, crewHours: 1.5 }, "en")).toBe("2 helpers · about 1.5 hours");
});

test("the short crew line for cards and the waitlist", () => {
  expect(crewText(de, { helpers: 3, crewHours: 3.5 }, "de")).toBe("3 Helfer · ≈ 3,5 h");
  expect(crewText(en, { helpers: 1, crewHours: 1 }, "en")).toBe("1 helper · ≈ 1 h");
});
