import { describe, expect, it } from 'vitest';
import { levelsWords } from './levels-words.ts';

const CHARACTER_LEVELS = { first: 1, last: 100 };

/** The words of a gem of these levels at the level shown. */
function wordsOf(first: number, last: number, level: number, comesAtLevel = false): string {
	return levelsWords({ levels: { first, last }, comesAtLevel }, level, CHARACTER_LEVELS);
}

describe('the levels of a card', () => {
	it('say where a gem comes, the word « level » written out, and where it stops before 100', () => {
		expect([
			wordsOf(59, 100, 59, true),
			wordsOf(59, 70, 59, true),
			wordsOf(23, 100, 30),
			wordsOf(15, 64, 30),
			wordsOf(1, 100, 30),
			wordsOf(1, 64, 30)
		]).toEqual([
			'New at level 59',
			'New at level 59, until 70',
			'From level 23',
			'From level 15 to 64',
			'From the start',
			'From the start, until 64'
		]);
	});

	it('say « New » for a gem that comes at the level, whatever its first level, and never for one set again there', () => {
		expect(wordsOf(1, 100, 1, true)).toBe('New at level 1');
		expect(wordsOf(31, 100, 31)).toBe('From level 31');
	});

	it('read the first and the last level of a character as given', () => {
		const levels = { levels: { first: 5, last: 90 }, comesAtLevel: false };
		expect(levelsWords(levels, 30, { first: 5, last: 90 })).toBe('From the start');
	});
});
