// Where the levels of a build sit on the track of the level band.

import { describe, expect, it } from 'vitest';
import { changesAt, levelAtRatio, levelPercent } from './level-track.ts';

const guideOfTheMaps = { lowest: 65, highest: 100 };

describe('the track of the level band', () => {
	it('puts the lowest level of a build at its left end and the highest at its right end', () => {
		expect([65, 79, 100].map((level) => levelPercent(level, guideOfTheMaps))).toEqual([0, 40, 100]);
	});

	it('puts the single level of a build that covers one at its left end', () => {
		expect(levelPercent(100, { lowest: 100, highest: 100 })).toBe(0);
	});

	it('reads the level at a point of the track, a point past an end taken at that end', () => {
		expect([-0.5, 0, 0.4, 1, 1.5].map((ratio) => levelAtRatio(ratio, guideOfTheMaps))).toEqual([
			65, 65, 79, 100, 100
		]);
	});

	it('counts the changes of a level, 0 where nothing changes', () => {
		const counts = [
			{ level: 10, changes: 2 },
			{ level: 40, changes: 3 }
		];
		expect([10, 11, 40].map((level) => changesAt(level, { counts }))).toEqual([2, 0, 3]);
	});
});
