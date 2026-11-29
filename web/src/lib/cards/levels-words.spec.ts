import { describe, expect, it } from 'vitest';
import { levelsWords } from './levels-words.ts';

describe('the levels of a card', () => {
	it('say since when a gem is held, the word « level » written out, and until when before the last level', () => {
		expect([
			levelsWords({ since: { kind: 'comesAtLevel' }, until: undefined }, 59),
			levelsWords({ since: { kind: 'comesAtLevel' }, until: 70 }, 59),
			levelsWords({ since: { kind: 'level', level: 23 }, until: undefined }, 30),
			levelsWords({ since: { kind: 'level', level: 15 }, until: 64 }, 30),
			levelsWords({ since: { kind: 'theStart' }, until: undefined }, 30),
			levelsWords({ since: { kind: 'theStart' }, until: 64 }, 30)
		]).toEqual([
			'New at level 59',
			'New at level 59, until 70',
			'From level 23',
			'From level 15 to 64',
			'From the start',
			'From the start, until 64'
		]);
	});
});
