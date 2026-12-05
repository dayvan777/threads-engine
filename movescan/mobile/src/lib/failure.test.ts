import { getDictionary } from "@/lib/i18n";
import { failureView } from "~/lib/failure";

const t = getDictionary("de");

test("server fail reasons use the web's copy; only the transient ones offer a retry", () => {
  expect(failureView("no_items", t)).toEqual({ text: t.scan.failedReasons.no_items, canRetry: true });
  expect(failureView("ai_error", t).canRetry).toBe(true);
  expect(failureView("frames_expired", t)).toEqual({ text: t.scan.failedReasons.frames_expired, canRetry: false });
  expect(failureView("frames_missing", t).canRetry).toBe(false);
});

test("limits cannot be retried today", () => {
  expect(failureView("device_limit", t)).toEqual({ text: t.scan.limitDevice, canRetry: false });
  expect(failureView("ip_limit", t)).toEqual({ text: t.scan.limitIp, canRetry: false });
});

test("connection problems and timeouts can be retried", () => {
  expect(failureView("network", t)).toEqual({ text: t.scan.networkError, canRetry: true });
  expect(failureView("upload", t)).toEqual({ text: t.scan.networkError, canRetry: true });
  expect(failureView("timeout", t)).toEqual({ text: t.app.failed.timeout, canRetry: true });
  expect(failureView("captcha", t)).toEqual({ text: t.app.failed.captcha, canRetry: true });
});

test("a lost scan or unreadable input needs a new scan", () => {
  expect(failureView("not_found", t)).toEqual({ text: t.app.failed.lost, canRetry: false });
  expect(failureView("unauthorized", t).text).toBe(t.app.failed.lost);
  expect(failureView("frames", t)).toEqual({ text: t.scan.videoError, canRetry: false });
  expect(failureView("too_many_photos", t)).toEqual({ text: t.scan.tooManyPhotos, canRetry: false });
});

test("anything else gets the generic text and a retry", () => {
  expect(failureView("server", t)).toEqual({ text: t.errors.generic, canRetry: true });
  expect(failureView("something_new", t)).toEqual({ text: t.errors.generic, canRetry: true });
});

test("refused upload URLs are retried as a new scan with the generic text", () => {
  expect(failureView("upload_expired", t)).toEqual({ text: t.errors.generic, canRetry: true });
});

test("a missing API configuration says so and offers no retry", () => {
  expect(failureView("config", t)).toEqual({ text: t.app.failed.config, canRetry: false });
});
