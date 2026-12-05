import { getDictionary } from "@/lib/i18n";
import { failureActions, failureText, needsConsent } from "~/lib/failure";

const t = getDictionary("de");

test("server fail reasons use the web's copy", () => {
  expect(failureText("no_items", t)).toBe(t.scan.failedReasons.no_items);
  expect(failureText("frames_expired", t)).toBe(t.scan.failedReasons.frames_expired);
});

test("limits, connection problems and timeouts have their own text", () => {
  expect(failureText("device_limit", t)).toBe(t.scan.limitDevice);
  expect(failureText("ip_limit", t)).toBe(t.scan.limitIp);
  expect(failureText("network", t)).toBe(t.scan.networkError);
  expect(failureText("upload", t)).toBe(t.scan.networkError);
  expect(failureText("timeout", t)).toBe(t.app.failed.timeout);
  expect(failureText("captcha", t)).toBe(t.app.failed.captcha);
});

test("a lost scan, unreadable input and missing config say so", () => {
  expect(failureText("not_found", t)).toBe(t.app.failed.lost);
  expect(failureText("unauthorized", t)).toBe(t.app.failed.lost);
  expect(failureText("frames", t)).toBe(t.scan.videoError);
  expect(failureText("too_many_photos", t)).toBe(t.scan.tooManyPhotos);
  expect(failureText("config", t)).toBe(t.app.failed.config);
});

test("anything else (and refused upload URLs) gets the generic text", () => {
  expect(failureText("server", t)).toBe(t.errors.generic);
  expect(failureText("something_new", t)).toBe(t.errors.generic);
  expect(failureText("upload_expired", t)).toBe(t.errors.generic);
});

test("one retry policy: only failureActions decides, and transient codes retry first", () => {
  for (const code of ["network", "upload", "upload_expired", "captcha", "timeout", "invalid_output", "ai_error", "server"]) {
    expect(failureActions(code).actions[0]).toBe("retry");
  }
  for (const code of ["no_items", "refused", "frames", "too_many_photos", "frames_expired", "not_found", "device_limit", "config"]) {
    expect(failureActions(code).actions).not.toContain("retry");
  }
});

test("a new take or new photos is a new upload: it asks for consent first", () => {
  expect(needsConsent("refilm")).toBe(true);
  expect(needsConsent("photos")).toBe(true);
  expect(needsConsent("retry")).toBe(false);
  expect(needsConsent("home")).toBe(false);
});

test("failureActions: content failures get filming tips and a new take; transient ones retry first", () => {
  expect(failureActions("no_items")).toEqual({ actions: ["refilm", "photos"], tips: true });
  expect(failureActions("refused")).toEqual({ actions: ["refilm", "photos"], tips: true });
  expect(failureActions("network")).toEqual({ actions: ["retry", "refilm"], tips: false });
  expect(failureActions("ai_error")).toEqual({ actions: ["retry", "refilm"], tips: false });
  expect(failureActions("something_new")).toEqual({ actions: ["retry", "refilm"], tips: false });
});

test("failureActions: unreadable video goes to photos, lost frames to a new take, limits only home", () => {
  expect(failureActions("frames")).toEqual({ actions: ["photos", "refilm"], tips: false });
  expect(failureActions("too_many_photos")).toEqual({ actions: ["photos", "refilm"], tips: false });
  expect(failureActions("frames_expired")).toEqual({ actions: ["refilm", "photos"], tips: false });
  expect(failureActions("not_found")).toEqual({ actions: ["refilm", "photos"], tips: false });
  expect(failureActions("device_limit")).toEqual({ actions: ["home"], tips: false });
  expect(failureActions("ip_limit")).toEqual({ actions: ["home"], tips: false });
  expect(failureActions("config")).toEqual({ actions: ["home"], tips: false });
});
