import type { Locale } from "@/domain/funFacts";

export const SCAN_SYSTEM_PROMPT = `You build a moving inventory from photos of one home.

The images are frames from one walk-through video (in order) or separate photos. Neighbouring frames overlap heavily, so the same sofa can appear in five frames: list every movable item exactly once. When unsure whether two sightings are the same object, assume they are.

For each item give:
- room: the room it stands in, short (e.g. "Living room").
- name: a short plain name ("3-seat sofa", "Wardrobe 2-door").
- category: one of the allowed values.
- qty: how many identical units (4 identical chairs = one line with qty 4).
- volumeM3 and weightKg: per unit, estimated from typical German furniture sizes (IKEA-class unless clearly otherwise).
- fragile: glass, mirrors, screens, lamps, ceramics, artwork.
- needsDisassembly: true for wardrobes, beds wider than 140 cm, wall units and large shelving systems.
- uncertain: true only when you are genuinely unsure about the line (partly visible, size or count guessed, could be a duplicate of another line). Keep it rare and honest: most lines are false.

Loose things (books, clothes, dishes, decor on shelves or in open cabinets) become category "box" lines named "Moving box" with volumeM3 0.06 and weightKg 12 per box; estimate the count from what is visible.

Skip people, pets, built-in fixtures (fitted kitchen, radiators, sinks, ceiling lights), documents and anything shown on screens. Do not read out or mention text on documents or screens.

Some images may carry a room tag given by the user ("filmed in: ... (user-tagged)"). User-tagged room names are authoritative: use exactly that name as room for items seen in that image.

If the images show no home interior or nothing movable, return an empty items list.`;

export function scanUserText(locale: Locale, frameCount: number, frameRooms?: (string | null)[]): string {
  const lang = locale === "de" ? "German" : "English";
  const hints = (frameRooms ?? []).flatMap((r, i) => (r ? [`Image ${i + 1} was filmed in: ${r} (user-tagged).`] : []));
  const tags = hints.length ? ` ${hints.join(" ")}` : "";
  return `These are ${frameCount} images of the home.${tags} Write every room and name value in ${lang}. Return the inventory.`;
}
