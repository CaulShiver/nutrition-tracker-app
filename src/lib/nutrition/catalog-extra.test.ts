import { describe, expect, it } from "vitest";
import { estimateItems } from "./estimate";
import { parseTranscript } from "./parse";

describe("expanded catalog matching", () => {
  it.each([
    ["grilled salmon with brown rice, avocado, and broccoli", ["salmon", "brown_rice", "avocado", "broccoli"]],
    ["banana and a protein bar", ["banana", "protein_bar"]],
    ["turkey and a sweet potato", ["turkey", "sweet_potato"]],
    ["overnight oats with cottage cheese", ["oats", "cottage_cheese"]],
    ["almonds and an apple", ["almonds", "apple"]],
    ["rice with spinach and tuna", ["white_rice", "spinach", "tuna"]],
    ["peanut butter on a banana", ["peanut_butter", "banana"]],
    ["white rice", ["white_rice"]],
    ["brown rice", ["brown_rice"]],
  ] as const)("parses %s to catalog ids", (transcript, catalogIds) => {
    const parsed = parseTranscript(transcript);
    expect(parsed.items.map((item) => item.catalogId)).toEqual([...catalogIds]);

    const estimated = estimateItems(parsed.items, "home_cooked");
    expect(estimated.every((item) => item.unknown === false)).toBe(true);
    expect(estimated.every((item) => item.catalogId !== undefined)).toBe(true);
    expect(estimated.map((item) => item.catalogId)).toEqual([...catalogIds]);
  });

  it("keeps chipotle rice inside the combo instead of a second rice item", () => {
    const parsed = parseTranscript(
      "chicken bowl from Chipotle with rice, beans, salsa, cheese",
    );
    expect(parsed.items.map((item) => item.catalogId)).toEqual([
      "chipotle_chicken_bowl",
    ]);
  });

  it("matches a Panera turkey sandwich combo and skips included foods", () => {
    const parsed = parseTranscript(
      "panera turkey sandwich with avocado and spinach",
    );
    expect(parsed.items.map((item) => item.catalogId)).toEqual([
      "panera_turkey_sandwich",
    ]);

    const estimated = estimateItems(parsed.items, "restaurant");
    expect(estimated).toHaveLength(1);
    expect(estimated[0]?.unknown).toBe(false);
    expect(estimated[0]?.nutrients.calories).toBeGreaterThan(0);
  });
});

describe("unknown foods still unknown", () => {
  it("does not invent a catalog id for a mystery pastry", () => {
    const parsed = parseTranscript("a mystery pastry from the train station");
    expect(parsed.items).toHaveLength(1);
    expect(parsed.items[0]?.catalogId).toBeUndefined();

    const estimated = estimateItems(parsed.items, "restaurant");
    expect(estimated[0]?.unknown).toBe(true);
    expect(estimated[0]?.confidence).toBeLessThanOrEqual(0.35);
    expect(estimated[0]?.nutrients.caloriesHigh).toBeGreaterThan(
      estimated[0]!.nutrients.calories,
    );
  });
});
