import { describe, expect, it } from "vitest";
import { parseTurnstileMessage, turnstileHtml } from "./turnstileMessage";

describe("parseTurnstileMessage", () => {
  it("parses a token", () => {
    expect(parseTurnstileMessage('{"type":"token","token":"abc"}')).toEqual({ kind: "token", token: "abc" });
  });
  it("parses interaction on/off", () => {
    expect(parseTurnstileMessage('{"type":"interaction","active":true}')).toEqual({ kind: "interaction", active: true });
    expect(parseTurnstileMessage('{"type":"interaction","active":false}')).toEqual({ kind: "interaction", active: false });
  });
  it("parses error and expired", () => {
    expect(parseTurnstileMessage('{"type":"error"}')).toEqual({ kind: "error" });
    expect(parseTurnstileMessage('{"type":"expired"}')).toEqual({ kind: "expired" });
  });
  it("treats garbage as noise", () => {
    for (const g of ["nope", "null", "42", '{"type":"other"}', '{"type":"token"}', '{"type":"token","token":""}', '{"token":"x"}', undefined, 5])
      expect(parseTurnstileMessage(g)).toBeNull();
  });
});

describe("turnstileHtml", () => {
  it("embeds the site key safely", () => {
    expect(turnstileHtml('k"</script>')).toContain('sitekey:"k\\"\\u003c/script>"');
  });
});
