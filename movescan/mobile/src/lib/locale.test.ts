import { pickLocale } from "~/lib/locale";

describe("pickLocale", () => {
  it("uses English only when the device language is English", () => {
    expect(pickLocale(["en"])).toBe("en");
    expect(pickLocale(["en-GB", "de"])).toBe("en");
    expect(pickLocale(["EN"])).toBe("en");
  });

  it("defaults to German for every other or unknown language", () => {
    expect(pickLocale(["de"])).toBe("de");
    expect(pickLocale(["fr", "en"])).toBe("de");
    expect(pickLocale([null])).toBe("de");
    expect(pickLocale([])).toBe("de");
  });
});
