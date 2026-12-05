import { ConfigError } from "~/lib/config";
import { sharePayload } from "~/lib/share";

test("with an API URL the share carries the message and the public result link", () => {
  expect(sharePayload("11,6 m³", "abc123", () => "https://movescan.example")).toEqual({
    message: "11,6 m³",
    url: "https://movescan.example/s/abc123",
  });
});

test("without an API URL (ConfigError) the share still opens, with the message only", () => {
  const missing = () => {
    throw new ConfigError("EXPO_PUBLIC_API_URL is not set");
  };
  expect(sharePayload("11,6 m³", "abc123", missing)).toEqual({ message: "11,6 m³" });
});

test("other errors are not hidden", () => {
  const broken = () => {
    throw new TypeError("boom");
  };
  expect(() => sharePayload("x", "abc123", broken)).toThrow(TypeError);
});
