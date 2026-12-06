import { frameTimestamps } from "@/domain/frames";

/** Longest room name the server takes (ItemFieldsSchema.room, frameRooms entries). */
export const MAX_ROOM_NAME = 40;

/** From `atSec` into the clip, frames belong to `room` (null: the user untagged). */
export type RoomMark = { atSec: number; room: string | null };

export function normaliseRoom(name: string | null | undefined): string | null {
  const s = name?.trim().slice(0, MAX_ROOM_NAME).trim();
  return s ? s : null;
}

/** Records a chip tap during filming. A second tap at the same moment replaces the first; the active room again is a no-op. */
export function markRoom(timeline: readonly RoomMark[], atSec: number, room: string | null): RoomMark[] {
  const r = normaliseRoom(room);
  const last = timeline[timeline.length - 1];
  if (last && last.atSec === atSec) return [...timeline.slice(0, -1), { atSec, room: r }];
  if ((last?.room ?? null) === r) return [...timeline];
  return [...timeline, { atSec, room: r }];
}

/** The room active at `sec` (the last mark at or before it), null before the first mark. */
export function roomAt(timeline: readonly RoomMark[], sec: number): string | null {
  let room: string | null = null;
  for (const m of timeline) {
    if (m.atSec > sec) break;
    room = m.room;
  }
  return room;
}

/** One room (or null) per frame the clip gives (same timestamps as the frame extraction). */
export function frameRoomsForVideo(timeline: readonly RoomMark[], durationSec: number): (string | null)[] {
  return frameTimestamps(durationSec).map((s) => roomAt(timeline, s));
}

/** While filming: the frames a stop right now would give, in total and in the active room. */
export function liveRoomFrames(timeline: readonly RoomMark[], elapsedSec: number): { room: string | null; here: number; total: number } {
  const room = roomAt(timeline, elapsedSec);
  const rooms = frameRoomsForVideo(timeline, elapsedSec);
  return { room, here: room === null ? 0 : rooms.filter((r) => r === room).length, total: rooms.length };
}

/** The `frameRooms` sent with a new scan: one entry per frame, or nothing when no frame was tagged. */
export function roomsPayload(rooms: readonly (string | null)[]): (string | null)[] | undefined {
  const out = rooms.map(normaliseRoom);
  return out.some((r) => r !== null) ? out : undefined;
}

/** Tagged rooms in order of first appearance, with how many frames each got. */
export function taggedRooms(rooms: readonly (string | null)[]): { room: string; frames: number }[] {
  const counts = new Map<string, number>();
  for (const r of rooms) if (r) counts.set(r, (counts.get(r) ?? 0) + 1);
  return [...counts].map(([room, frames]) => ({ room, frames }));
}
