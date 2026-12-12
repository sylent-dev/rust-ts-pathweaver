// The time a search in the tree takes (passive-search.ts), on the passives the tree of the game
// data of the page draws without a build: the first search, which reads the words of every text,
// then each key of « crit hit » typed. Run it, in Node, where V8 runs the script as Chromium does:
//
//     VITE_MEASURE=1 npx vitest --run --project server passive-search-cost
//
// Measured on 2026-12-12 (9b), on the owner's machine, in three runs:
//
//     the first search: 12.6 to 14.8 ms
//     a key typed next: 1.8 to 1.9 ms
//
// A first version of the rule, never committed, read the words of every text again at each
// search: 6.2 to 6.4 ms a key typed, measured the same way the same day.
//
// Beside the 2.5 to 6 ms of a drawing with a search (`specs.md`, Passive tree), under a frame of
// the screen.

import { describe, it } from 'vitest';
import { loadGameData } from '#lib/game-data/game-data.ts';
import { passivesFound } from './passive-search.ts';

/** The keys of a search typed, one search each. */
const KEYS_TYPED = ['c', 'cr', 'cri', 'crit', 'crit ', 'crit h', 'crit hi', 'crit hit'];

describe.skipIf(import.meta.env.VITE_MEASURE !== '1')('the search in the tree of the game', () => {
	it('takes a time measured', async () => {
		const gameData = await loadGameData();
		const { passives } = gameData.passiveTree.drawn;
		const timeOf = (typed: string) => {
			const start = performance.now();
			passivesFound(passives, gameData.passiveText, typed);
			return performance.now() - start;
		};
		const [first = 0, ...next] = KEYS_TYPED.map(timeOf);
		const meanOfNext = next.reduce((sum, time) => sum + time, 0) / next.length;
		console.log(
			`the first search: ${first.toFixed(1)} ms; a key typed next: ${meanOfNext.toFixed(1)} ms`
		);
	});
});
