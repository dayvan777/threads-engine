import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTurnstileController } from "./turnstileController";

function setup() {
  const onToken = vi.fn();
  const onError = vi.fn();
  const c = createTurnstileController({ onToken, onError, timeoutMs: 15_000 });
  return { c, onToken, onError };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("turnstile controller", () => {
  it("times out once with captcha when no token arrives", () => {
    const { c, onError } = setup();
    c.start();
    vi.advanceTimersByTime(14_999);
    expect(onError).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    vi.advanceTimersByTime(60_000);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith("captcha");
  });
  it("token cancels the timer and no error follows", () => {
    const { c, onToken, onError } = setup();
    c.start();
    c.handle({ kind: "token", token: "t" });
    vi.advanceTimersByTime(60_000);
    expect(onToken).toHaveBeenCalledWith("t");
    expect(onError).not.toHaveBeenCalled();
  });
  it("interaction pauses the timeout", () => {
    const { c, onError } = setup();
    c.start();
    c.handle({ kind: "interaction", active: true });
    vi.advanceTimersByTime(60_000);
    expect(onError).not.toHaveBeenCalled();
  });
  it("after-interactive without a token re-arms the timeout", () => {
    const { c, onError } = setup();
    c.start();
    c.handle({ kind: "interaction", active: true });
    c.handle({ kind: "interaction", active: false });
    vi.advanceTimersByTime(15_000);
    expect(onError).toHaveBeenCalledTimes(1);
  });
  it("after-interactive after a token does not error", () => {
    const { c, onToken, onError } = setup();
    c.start();
    c.handle({ kind: "interaction", active: true });
    c.handle({ kind: "token", token: "t" });
    c.handle({ kind: "interaction", active: false });
    vi.advanceTimersByTime(60_000);
    expect(onToken).toHaveBeenCalledTimes(1);
    expect(onError).not.toHaveBeenCalled();
  });
  it("expired after a token re-arms and errors if no new token", () => {
    const { c, onError } = setup();
    c.start();
    c.handle({ kind: "token", token: "t" });
    c.handle({ kind: "expired" });
    vi.advanceTimersByTime(15_000);
    expect(onError).toHaveBeenCalledTimes(1);
  });
  it("expired then a new token does not error", () => {
    const { c, onToken, onError } = setup();
    c.start();
    c.handle({ kind: "token", token: "a" });
    c.handle({ kind: "expired" });
    c.handle({ kind: "token", token: "b" });
    vi.advanceTimersByTime(60_000);
    expect(onToken).toHaveBeenCalledTimes(2);
    expect(onError).not.toHaveBeenCalled();
  });
  it("expired after an error does not re-arm", () => {
    const { c, onError } = setup();
    c.start();
    c.handle({ kind: "error" });
    c.handle({ kind: "expired" });
    vi.advanceTimersByTime(60_000);
    expect(onError).toHaveBeenCalledTimes(1);
  });
  it("error fires onError exactly once, including repeats and timeout", () => {
    const { c, onError } = setup();
    c.start();
    c.handle({ kind: "error" });
    c.handle({ kind: "error" });
    vi.advanceTimersByTime(60_000);
    expect(onError).toHaveBeenCalledTimes(1);
  });
  it("a token after an error is ignored", () => {
    const { c, onToken } = setup();
    c.start();
    c.handle({ kind: "error" });
    c.handle({ kind: "token", token: "t" });
    expect(onToken).not.toHaveBeenCalled();
  });
  it("dispose cancels the timer", () => {
    const { c, onError } = setup();
    c.start();
    c.dispose();
    vi.advanceTimersByTime(60_000);
    expect(onError).not.toHaveBeenCalled();
  });
});
