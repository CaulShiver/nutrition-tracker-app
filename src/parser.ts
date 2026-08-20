import { ALIAS_INDEX } from './foods.js';
import type { ParsedItem } from './types.js';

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
};

/**
 * Parse a spoken/typed meal transcript into structured food items.
 *
 * The parser is deliberately simple: it splits the transcript on conjunctions
 * and punctuation, then greedily matches the longest known food alias in each
 * chunk and reads an optional leading quantity. Unrecognized chunks are still
 * returned (recognized=false) so the caller can surface uncertainty per PRD.md.
 */
export function parseTranscript(transcript: string): ParsedItem[] {
  const normalized = transcript
    .toLowerCase()
    .replace(/[.!?;]/g, ',')
    .replace(/\band\b/g, ',')
    .replace(/\bwith\b/g, ',')
    .replace(/\bplus\b/g, ',');

  const chunks = normalized
    .split(',')
    .map((c) => c.trim())
    .filter((c) => c.length > 0);

  const items: ParsedItem[] = [];
  for (const chunk of chunks) {
    const match = ALIAS_INDEX.find(({ phrase }) => new RegExp(`\\b${escapeRegExp(phrase)}\\b`).test(chunk));
    const quantity = extractQuantity(chunk);

    if (match) {
      items.push({ food: match.food.name, phrase: chunk, quantity, recognized: true });
    } else {
      items.push({ food: null, phrase: chunk, quantity, recognized: false });
    }
  }

  return items;
}

function extractQuantity(chunk: string): number {
  const digitMatch = chunk.match(/(\d+(?:\.\d+)?)/);
  if (digitMatch && digitMatch[1] !== undefined) {
    return Number(digitMatch[1]);
  }
  for (const token of chunk.split(/\s+/)) {
    const word = NUMBER_WORDS[token];
    if (word !== undefined) {
      return word;
    }
  }
  return 1;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
