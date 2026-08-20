import type { NutrientValues } from "./schema";

export interface FoodCatalogEntry {
  id: string;
  name: string;
  aliases: string[];
  servingQty: number;
  servingUnit: string;
  nutrients: NutrientValues;
  includes?: string[];
}

export const FOOD_CATALOG: FoodCatalogEntry[] = [
  {
    id: "egg",
    name: "egg",
    aliases: ["scrambled eggs", "scrambled egg", "eggs", "egg"],
    servingQty: 1,
    servingUnit: "each",
    nutrients: {
      calories: 72,
      proteinG: 6.3,
      carbsG: 0.4,
      fatG: 4.8,
      fiberG: 0,
      sodiumMg: 71,
    },
  },
  {
    id: "whole_wheat_toast",
    name: "whole wheat toast",
    aliases: ["whole wheat toast", "toast"],
    servingQty: 1,
    servingUnit: "slice",
    nutrients: {
      calories: 90,
      proteinG: 4,
      carbsG: 15,
      fatG: 1.2,
      fiberG: 2,
      sodiumMg: 150,
    },
  },
  {
    id: "greek_yogurt",
    name: "greek yogurt",
    aliases: ["greek yogurt", "yogurt"],
    servingQty: 1,
    servingUnit: "cup",
    nutrients: {
      calories: 130,
      proteinG: 20,
      carbsG: 8,
      fatG: 0.7,
      fiberG: 0,
      sodiumMg: 65,
    },
  },
  {
    id: "blueberries",
    name: "blueberries",
    aliases: ["blueberries", "berries"],
    servingQty: 0.75,
    servingUnit: "cup",
    nutrients: {
      calories: 70,
      proteinG: 0.7,
      carbsG: 14,
      fatG: 0.3,
      fiberG: 3,
      sodiumMg: 1,
    },
  },
  {
    id: "grilled_chicken",
    name: "grilled chicken",
    aliases: ["grilled chicken", "chicken cooked", "chicken"],
    servingQty: 4,
    servingUnit: "oz",
    nutrients: {
      calories: 185,
      proteinG: 35,
      carbsG: 0,
      fatG: 4,
      fiberG: 0,
      sodiumMg: 210,
    },
  },
  {
    id: "quinoa",
    name: "quinoa",
    aliases: ["quinoa"],
    servingQty: 1,
    servingUnit: "cup",
    nutrients: {
      calories: 222,
      proteinG: 8,
      carbsG: 40,
      fatG: 3.6,
      fiberG: 5,
      sodiumMg: 13,
    },
  },
  {
    id: "chickpeas",
    name: "chickpeas",
    aliases: ["chickpeas", "garbanzo beans"],
    servingQty: 0.5,
    servingUnit: "cup",
    nutrients: {
      calories: 135,
      proteinG: 7,
      carbsG: 22,
      fatG: 2,
      fiberG: 6,
      sodiumMg: 160,
    },
  },
  {
    id: "cucumber",
    name: "cucumber",
    aliases: ["cucumber"],
    servingQty: 1,
    servingUnit: "cup",
    nutrients: {
      calories: 16,
      proteinG: 0.7,
      carbsG: 3.8,
      fatG: 0.1,
      fiberG: 0.5,
      sodiumMg: 2,
    },
  },
  {
    id: "feta",
    name: "feta",
    aliases: ["feta"],
    servingQty: 1,
    servingUnit: "oz",
    nutrients: {
      calories: 75,
      proteinG: 4,
      carbsG: 1.2,
      fatG: 6,
      fiberG: 0,
      sodiumMg: 260,
    },
  },
  {
    id: "whey_protein",
    name: "whey protein shake",
    aliases: [
      "whey protein shake",
      "protein shake",
      "scoop whey",
      "whey protein",
    ],
    servingQty: 1,
    servingUnit: "scoop",
    nutrients: {
      calories: 130,
      proteinG: 24,
      carbsG: 3,
      fatG: 2,
      fiberG: 0,
      sodiumMg: 150,
    },
  },
  {
    id: "chipotle_chicken_bowl",
    name: "Chipotle chicken bowl",
    aliases: [
      "chicken bowl from chipotle",
      "chipotle chicken bowl",
      "chipotle",
    ],
    servingQty: 1,
    servingUnit: "bowl",
    nutrients: {
      calories: 580,
      proteinG: 45,
      carbsG: 70,
      fatG: 24,
      fiberG: 14,
      sodiumMg: 1230,
    },
    includes: ["rice", "beans", "salsa", "cheese", "chicken"],
  },
  {
    id: "hot_dog",
    name: "hot dog",
    aliases: ["gas station hot dog", "hot dog", "hotdog"],
    servingQty: 1,
    servingUnit: "each",
    nutrients: {
      calories: 290,
      proteinG: 10,
      carbsG: 24,
      fatG: 18,
      fiberG: 1,
      sodiumMg: 810,
    },
  },
  {
    id: "chips",
    name: "chips",
    aliases: ["small bag of chips", "bag of chips", "chips"],
    servingQty: 1,
    servingUnit: "bag",
    nutrients: {
      calories: 230,
      proteinG: 3,
      carbsG: 15,
      fatG: 15,
      fiberG: 1.5,
      sodiumMg: 290,
    },
  },
  {
    id: "olive_oil",
    name: "olive oil",
    aliases: ["olive oil", "cooked in olive oil"],
    servingQty: 1,
    servingUnit: "tbsp",
    nutrients: {
      calories: 119,
      proteinG: 0,
      carbsG: 0,
      fatG: 13.5,
      fiberG: 0,
      sodiumMg: 0,
    },
  },
  {
    id: "oats",
    name: "oats",
    aliases: ["oatmeal", "oats"],
    servingQty: 1,
    servingUnit: "cup",
    nutrients: {
      calories: 154,
      proteinG: 6,
      carbsG: 27,
      fatG: 3,
      fiberG: 4,
      sodiumMg: 2,
    },
  },
  {
    id: "cottage_cheese",
    name: "cottage cheese",
    aliases: ["cottage cheese"],
    servingQty: 1,
    servingUnit: "cup",
    nutrients: {
      calories: 180,
      proteinG: 25,
      carbsG: 8,
      fatG: 5,
      fiberG: 0,
      sodiumMg: 600,
    },
  },
];

const SKIP_PHRASES = [
  "with water",
  "water",
  "gas station",
  "train station",
  "from the train station",
  "a mystery",
];

export function catalogById(id: string): FoodCatalogEntry | undefined {
  return FOOD_CATALOG.find((entry) => entry.id === id);
}

export function aliasesByLength(): Array<{
  alias: string;
  entry: FoodCatalogEntry;
}> {
  return FOOD_CATALOG.flatMap((entry) =>
    entry.aliases.map((alias) => ({ alias: alias.toLowerCase(), entry })),
  ).sort((a, b) => b.alias.length - a.alias.length);
}

export function shouldSkipPhrase(phrase: string): boolean {
  const normalized = phrase.trim().toLowerCase();
  return SKIP_PHRASES.includes(normalized);
}
