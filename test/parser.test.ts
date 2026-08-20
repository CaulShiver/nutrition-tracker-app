import { describe, expect, it } from 'vitest';
import { parseTranscript } from '../src/parser.js';

describe('parseTranscript', () => {
  it('parses multiple foods joined by "and" / "with"', () => {
    const items = parseTranscript('two eggs and a bowl of oatmeal with milk');
    const recognized = items.filter((i) => i.recognized);
    const foods = recognized.map((i) => i.food);

    expect(foods).toContain('egg');
    expect(foods).toContain('oatmeal');
    expect(foods).toContain('milk');
  });

  it('reads word-based quantities', () => {
    const [egg] = parseTranscript('two eggs');
    expect(egg?.food).toBe('egg');
    expect(egg?.quantity).toBe(2);
  });

  it('reads digit-based quantities', () => {
    const [rice] = parseTranscript('3 cups of rice');
    expect(rice?.food).toBe('rice');
    expect(rice?.quantity).toBe(3);
  });

  it('defaults quantity to 1 when none is given', () => {
    const [banana] = parseTranscript('banana');
    expect(banana?.quantity).toBe(1);
  });

  it('marks unknown phrases as unrecognized instead of dropping them', () => {
    const items = parseTranscript('a serving of dragonfruit');
    expect(items).toHaveLength(1);
    expect(items[0]?.recognized).toBe(false);
    expect(items[0]?.food).toBeNull();
  });
});
