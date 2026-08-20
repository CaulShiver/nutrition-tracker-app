import { aliasesByLength, shouldSkipPhrase, type FoodCatalogEntry } from "./catalog";
import { type IngestCommand, type ParsedItem, assertNever } from "./schema";

const NUMBER_WORDS: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  half: 0.5,
  dozen: 12,
};

const UNITS = [
  "slices",
  "slice",
  "cups",
  "cup",
  "scoops",
  "scoop",
  "bowls",
  "bowl",
  "bags",
  "bag",
  "ounces",
  "ounce",
  "oz",
  "grams",
  "gram",
  "tbsp",
  "tablespoons",
  "tablespoon",
  "g",
];

export interface ParsedTranscript {
  command: IngestCommand;
  items: ParsedItem[];
  editTarget?: string;
}

interface AliasMatch {
  start: number;
  end: number;
  alias: string;
  entry: FoodCatalogEntry;
}

export function parseTranscript(transcript: string): ParsedTranscript {
  const normalized = transcript.trim().toLowerCase().replace(/\s+/g, " ");
  const command = detectCommand(normalized);
  const body = stripCommandPrefix(normalized, command);
  const items = extractItems(body);

  if (command === "edit") {
    return {
      command,
      items,
      editTarget: items[0]?.name ?? body,
    };
  }

  return { command, items };
}

export function detectCommand(transcript: string): IngestCommand {
  const normalized = transcript.trim().toLowerCase();
  if (
    normalized.startsWith("delete") ||
    normalized.startsWith("remove last") ||
    normalized.includes("delete last meal")
  ) {
    return "delete";
  }
  if (normalized.startsWith("edit") || normalized.startsWith("change")) {
    return "edit";
  }
  if (normalized.startsWith("add ")) {
    return "add";
  }
  return "add";
}

function stripCommandPrefix(transcript: string, command: IngestCommand): string {
  switch (command) {
    case "add":
      return transcript.replace(/^add\s+/, "").replace(/^log\s+/, "");
    case "edit":
      return transcript
        .replace(/^(edit|change)\s+/, "")
        .replace(/^.*\s+to\s+/, "");
    case "delete":
      return transcript.replace(
        /^(delete|remove)(\s+last)?(\s+meal)?\s*/,
        "",
      );
    default:
      return assertNever(command, "ingest command");
  }
}

function extractItems(body: string): ParsedItem[] {
  const matches = findNonOverlappingMatches(body);
  const usedIncludes = new Set<string>();
  for (const match of matches) {
    for (const included of match.entry.includes ?? []) {
      usedIncludes.add(included);
    }
  }

  const items: ParsedItem[] = [];
  for (const match of matches) {
    if (usedIncludes.has(match.entry.id) || usedIncludes.has(match.alias)) {
      continue;
    }
    const prefix = body.slice(0, match.start);
    const lastSeparator = Math.max(
      prefix.lastIndexOf(","),
      prefix.lastIndexOf(" and "),
      prefix.lastIndexOf(" with "),
    );
    const quantityPhrase = prefix.slice(lastSeparator + 1).trim();
    const { quantity, unit, explicit } = parseQuantity(quantityPhrase, match.entry);
    items.push({
      name: match.entry.name,
      quantity,
      unit,
      catalogId: match.entry.id,
      rawPhrase: body.slice(Math.max(0, lastSeparator + 1), match.end).trim(),
      explicitQuantity: explicit,
    });
  }

  if (items.length === 0) {
    const leftover = body.trim();
    if (leftover && !shouldSkipPhrase(leftover)) {
      items.push({
        name: leftover,
        quantity: 1,
        unit: "serving",
        rawPhrase: leftover,
        explicitQuantity: false,
      });
    }
  }

  return items;
}

function findNonOverlappingMatches(body: string): AliasMatch[] {
  const found: AliasMatch[] = [];
  const occupied = new Array<boolean>(body.length).fill(false);

  for (const { alias, entry } of aliasesByLength()) {
    let from = 0;
    while (from < body.length) {
      const index = body.indexOf(alias, from);
      if (index === -1) {
        break;
      }
      const end = index + alias.length;
      const overlaps = occupied.slice(index, end).some(Boolean);
      from = index + 1;
      if (overlaps) {
        continue;
      }
      for (let i = index; i < end; i += 1) {
        occupied[i] = true;
      }
      found.push({ start: index, end, alias, entry });
    }
  }

  return found.sort((a, b) => a.start - b.start);
}

function parseQuantity(
  phrase: string,
  entry: FoodCatalogEntry,
): { quantity: number; unit: string; explicit: boolean } {
  const tokens = phrase
    .toLowerCase()
    .replace(/[^a-z0-9./\s-]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  let quantity: number | undefined;
  let unit: string | undefined;

  for (const token of tokens) {
    if (token in NUMBER_WORDS) {
      quantity = NUMBER_WORDS[token];
      continue;
    }
    const numeric = Number.parseFloat(token);
    if (!Number.isNaN(numeric)) {
      quantity = numeric;
      continue;
    }
    if (UNITS.includes(token)) {
      unit = normalizeUnit(token);
    }
  }

  return {
    quantity: quantity ?? entry.servingQty,
    unit: unit ?? entry.servingUnit,
    explicit: quantity !== undefined,
  };
}

function normalizeUnit(unit: string): string {
  switch (unit) {
    case "slices":
      return "slice";
    case "cups":
      return "cup";
    case "scoops":
      return "scoop";
    case "bowls":
      return "bowl";
    case "bags":
      return "bag";
    case "ounces":
    case "ounce":
      return "oz";
    case "grams":
    case "gram":
      return "g";
    case "tablespoons":
    case "tablespoon":
      return "tbsp";
    case "slice":
    case "cup":
    case "scoop":
    case "bowl":
    case "bag":
    case "oz":
    case "g":
    case "tbsp":
      return unit;
    default:
      return unit;
  }
}
