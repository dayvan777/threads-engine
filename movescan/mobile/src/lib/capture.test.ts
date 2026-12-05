import { getDictionary } from "@/lib/i18n";
import { MIN_VIDEO_SEC, TARGET_HINT_FROM_SEC, formatElapsed, guidanceFor, isCacheFile, shouldConfirmStop, showTargetHint } from "~/lib/capture";

const g = getDictionary("de").app.capture.guidance;
const line = (elapsed: number, mode: "video" | "photos", rec: boolean) => g[guidanceFor(elapsed, mode, rec)];

describe("guidanceFor", () => {
  it("asks to start in the doorway before recording", () => {
    expect(line(0, "video", false)).toBe("Stell dich in die Tür und halte das Handy hoch.");
  });

  it("asks to film slowly during the first 5 seconds", () => {
    expect(line(0, "video", true)).toBe("Filme langsam. Zeig jeden Raum und jede Ecke.");
    expect(line(4.9, "video", true)).toBe("Filme langsam. Zeig jeden Raum und jede Ecke.");
  });

  it("rotates the recording lines by time, not randomly", () => {
    expect(line(5, "video", true)).toBe("Schwenke ruhig von links nach rechts.");
    expect(line(12.9, "video", true)).toBe("Schwenke ruhig von links nach rechts.");
    expect(line(13, "video", true)).toBe("Zeig auch Schränke geöffnet.");
    expect(line(21, "video", true)).toBe("Weiter zum nächsten Raum, sag ihn dabei laut an.");
    expect(line(29, "video", true)).toBe("Schwenke ruhig von links nach rechts.");
  });

  it("has one line for photo mode", () => {
    expect(guidanceFor(0, "photos", false)).toBe("photos");
    expect(guidanceFor(30, "photos", false)).toBe("photos");
  });
});

describe("shouldConfirmStop", () => {
  it("confirms under 15 s and not from 15 s on", () => {
    expect(MIN_VIDEO_SEC).toBe(15);
    expect(shouldConfirmStop(0)).toBe(true);
    expect(shouldConfirmStop(14.9)).toBe(true);
    expect(shouldConfirmStop(15)).toBe(false);
    expect(shouldConfirmStop(90)).toBe(false);
  });
});

describe("showTargetHint", () => {
  it("shows the 60-90 s target only after 20 s of recording", () => {
    expect(TARGET_HINT_FROM_SEC).toBe(20);
    expect(showTargetHint(19.9, true)).toBe(false);
    expect(showTargetHint(20, true)).toBe(true);
    expect(showTargetHint(30, false)).toBe(false);
  });
});

describe("formatElapsed", () => {
  it("formats m:ss with whole seconds", () => {
    expect(formatElapsed(0)).toBe("0:00");
    expect(formatElapsed(9.8)).toBe("0:09");
    expect(formatElapsed(75)).toBe("1:15");
    expect(formatElapsed(600)).toBe("10:00");
  });
});

describe("isCacheFile", () => {
  const cache = "file:///var/mobile/Containers/Data/Application/X/Library/Caches/";
  it("only accepts files inside the app cache directory", () => {
    expect(isCacheFile(`${cache}ImageManipulator/a.jpg`, cache)).toBe(true);
    expect(isCacheFile("file:///var/mobile/Media/DCIM/a.jpg", cache)).toBe(false);
    expect(isCacheFile(`${cache}../Documents/a.jpg`, cache)).toBe(false);
    expect(isCacheFile(`${cache}a.jpg`, null)).toBe(false);
    expect(isCacheFile(cache, cache)).toBe(false);
  });
});
