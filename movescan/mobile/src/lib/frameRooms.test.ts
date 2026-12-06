import { frameRoomsForVideo, liveRoomFrames, markRoom, normaliseRoom, roomAt, roomsPayload, taggedRooms, type RoomMark } from "./frameRooms";

describe("normaliseRoom", () => {
  it("trims, caps at 40 characters and turns empty into null", () => {
    expect(normaliseRoom("  Küche ")).toBe("Küche");
    expect(normaliseRoom("   ")).toBeNull();
    expect(normaliseRoom(null)).toBeNull();
    expect(normaliseRoom("x".repeat(50))).toHaveLength(40);
  });
});

describe("markRoom / roomAt", () => {
  it("records each change with its time; a tap at the same moment replaces the last one", () => {
    let t: RoomMark[] = [];
    t = markRoom(t, 0, "Flur");
    t = markRoom(t, 12.4, "Wohnzimmer");
    t = markRoom(t, 12.4, "Küche");
    expect(t).toEqual([{ atSec: 0, room: "Flur" }, { atSec: 12.4, room: "Küche" }]);
  });

  it("ignores a tap on the room that is already active", () => {
    const t = markRoom(markRoom([], 0, "Flur"), 5, "Flur");
    expect(t).toEqual([{ atSec: 0, room: "Flur" }]);
  });

  it("answers the room active at a moment, null before the first tag or after untagging", () => {
    const t = markRoom(markRoom(markRoom([], 4, "Flur"), 10, "Küche"), 20, null);
    expect(roomAt(t, 2)).toBeNull();
    expect(roomAt(t, 4)).toBe("Flur");
    expect(roomAt(t, 9.99)).toBe("Flur");
    expect(roomAt(t, 10)).toBe("Küche");
    expect(roomAt(t, 25)).toBeNull();
  });
});

describe("frameRoomsForVideo", () => {
  it("maps every extracted frame (frameTimestamps) to the room active at its timestamp", () => {
    // 20 s → 10 frames at 1, 3, 5, …, 19 s.
    const t = markRoom(markRoom([], 0, "Flur"), 6, "Wohnzimmer");
    expect(frameRoomsForVideo(t, 20)).toEqual(["Flur", "Flur", "Flur", "Wohnzimmer", "Wohnzimmer", "Wohnzimmer", "Wohnzimmer", "Wohnzimmer", "Wohnzimmer", "Wohnzimmer"]);
  });

  it("has one entry per frame, also for long clips (24 frames) and without any tag", () => {
    const rooms = frameRoomsForVideo([], 180);
    expect(rooms).toHaveLength(24);
    expect(rooms.every((r) => r === null)).toBe(true);
  });

  it("is empty for a clip without frames", () => {
    expect(frameRoomsForVideo([{ atSec: 0, room: "Flur" }], 0)).toEqual([]);
  });
});

describe("liveRoomFrames", () => {
  it("counts the frames a stop now would give, in total and for the active room", () => {
    const t = markRoom(markRoom([], 0, "Flur"), 10, "Wohnzimmer");
    // 24 s → 12 frames at 1, 3, …, 23 s: 5 in the hallway, 7 in the living room.
    expect(liveRoomFrames(t, 24)).toEqual({ room: "Wohnzimmer", here: 7, total: 12 });
  });

  it("has no room and no frames before recording starts; untagged frames count only in the total", () => {
    expect(liveRoomFrames([], 0)).toEqual({ room: null, here: 0, total: 0 });
    expect(liveRoomFrames([], 4)).toEqual({ room: null, here: 0, total: 2 });
  });
});

describe("roomsPayload", () => {
  it("is left out when no frame has a room", () => {
    expect(roomsPayload([null, null])).toBeUndefined();
    expect(roomsPayload([])).toBeUndefined();
  });

  it("keeps one entry per frame, normalised", () => {
    expect(roomsPayload([" Küche ", null, ""])).toEqual(["Küche", null, null]);
  });
});

describe("taggedRooms", () => {
  it("lists the tagged rooms in order of first appearance with their frame counts", () => {
    expect(taggedRooms(["Flur", "Flur", null, "Küche", "Flur"])).toEqual([
      { room: "Flur", frames: 3 },
      { room: "Küche", frames: 1 },
    ]);
    expect(taggedRooms([null])).toEqual([]);
  });
});
