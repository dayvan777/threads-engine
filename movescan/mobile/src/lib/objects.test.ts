import type { Item } from "@/domain/inventory";
import { objectForCategory, objectForRoom } from "./objects";

const item = (room: string, category: Item["category"], qty: number, volumeM3: number): Item => ({
  id: `${room}-${category}`, room, name: category, category, qty, volumeM3, weightKg: 10, fragile: false, needsDisassembly: false,
});

describe("objectForCategory", () => {
  it("picks one object of the family for every category", () => {
    expect(objectForCategory("seating")).toBe("sofa");
    expect(objectForCategory("storage")).toBe("wardrobe");
    expect(objectForCategory("bed")).toBe("wardrobe");
    expect(objectForCategory("appliance")).toBe("kitchen");
    expect(objectForCategory("box")).toBe("boxes");
    expect(objectForCategory("decor")).toBe("fragile");
    expect(objectForCategory("other")).toBe("boxes");
  });
});

describe("objectForRoom", () => {
  it("knows the usual room names in both languages", () => {
    expect(objectForRoom("Küche", [])).toBe("kitchen");
    expect(objectForRoom("Kitchen", [])).toBe("kitchen");
    expect(objectForRoom("Schlafzimmer", [])).toBe("wardrobe");
    expect(objectForRoom("Living room", [])).toBe("sofa");
    expect(objectForRoom("Flur", [])).toBe("boxes");
    expect(objectForRoom("Kinderzimmer", [])).toBe("wardrobe");
  });

  it("otherwise shows the category with the most volume in that room", () => {
    const items = [item("Atelier", "decor", 1, 0.1), item("Atelier", "table", 1, 1.2), item("Atelier", "box", 10, 0.06), item("Bad", "appliance", 1, 3)];
    expect(objectForRoom("Atelier", items)).toBe("wardrobe");
    expect(objectForRoom("Garage", [])).toBe("boxes");
  });
});
