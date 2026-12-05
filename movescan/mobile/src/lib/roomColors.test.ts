import { roomColorMap } from "~/lib/roomColors";
import { roomPalette } from "~/theme";

test("rooms take the palette in the order given: violet, coral, green, sky, then more", () => {
  const m = roomColorMap(["Schlafzimmer", "Wohnzimmer", "Küche", "Flur", "Bad"]);
  expect([...m.values()]).toEqual(roomPalette.slice(0, 5));
  expect(m.get("Schlafzimmer")).toBe("#8B6CFF");
  expect(m.get("Flur")).toBe("#4FB2FF");
});

test("past the palette the colours repeat", () => {
  const rooms = Array.from({ length: roomPalette.length + 2 }, (_, i) => `R${i}`);
  const m = roomColorMap(rooms);
  expect(m.get(`R${roomPalette.length}`)).toBe(roomPalette[0]);
  expect(m.get(`R${roomPalette.length + 1}`)).toBe(roomPalette[1]);
});

test("with a base map, known rooms keep their colour and new rooms take colours not yet used", () => {
  const base = roomColorMap(["Schlafzimmer", "Wohnzimmer", "Küche"]);
  const m = roomColorMap(["Küche", "Neuer Raum", "Schlafzimmer"], base);
  expect(m.get("Küche")).toBe(base.get("Küche"));
  expect(m.get("Schlafzimmer")).toBe(base.get("Schlafzimmer"));
  expect(m.get("Neuer Raum")).toBe(roomPalette[3]);
  // The base map is not changed.
  expect(base.has("Neuer Raum")).toBe(false);
});

test("every palette colour is a solid #rrggbb, distinct from the others", () => {
  for (const c of roomPalette) expect(c).toMatch(/^#[0-9A-F]{6}$/);
  expect(new Set(roomPalette).size).toBe(roomPalette.length);
});
