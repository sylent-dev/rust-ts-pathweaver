// Where the levels of a build sit on the track of the level band.

import { describe, expect, it } from 'vitest';
import { changeCountAt, covers, levelAtRatio, levelPercent, tailStart } from './level-track.ts';

const guideOfTheMaps = { lowest: 65, highest: 100 };

describe('the track of the level band', () => {
	it('puts the lowest level of a build at its left end and the highest at its right end', () => {
		expect([65, 79, 100].map((level) => levelPercent(level, guideOfTheMaps))).toEqual([0, 40, 100]);
	});

	it('puts the single level of a build that covers one at its left end', () => {
		expect(levelPercent(100, { lowest: 100, highest: 100 })).toBe(0);
	});

	it('reads the whole level nearest to a point of the track, a point past an end taken at that end', () => {
		expect(
			[-0.5, 0, 0.4, 0.41, 0.42, 1, 1.5].map((ratio) => levelAtRatio(ratio, guideOfTheMaps))
		).toEqual([65, 65, 79, 79, 80, 100, 100]);
	});

	it('draws the tail of the dragged cursor behind it, three times its step, 72 pixels at most', () => {
		// A track of 720 pixels: 72 pixels are 10 %.
		expect([
			tailStart(50, 52, 720),
			tailStart(52, 50, 720),
			tailStart(20, 60, 720),
			tailStart(60, 20, 720)
		]).toEqual([46, 56, 50, 30]);
	});

	it('tells the words the cursor covers or touches, not those a pixel away', () => {
		const words = { left: 100, right: 120, top: 56, bottom: 67 };
		const cursorAt = (left: number, top: number) => ({
			left,
			right: left + 4,
			top,
			bottom: top + 26
		});
		expect([
			covers(cursorAt(110, 30), words),
			covers(cursorAt(96, 30), words),
			covers(cursorAt(120, 30), words),
			covers(cursorAt(95, 30), words),
			covers(cursorAt(121, 30), words),
			covers(cursorAt(110, 29), words)
		]).toEqual([true, true, true, false, false, false]);
	});

	it('counts the changes of a level, 0 where nothing changes', () => {
		const changeCounts = [
			{ level: 10, changeCount: 2 },
			{ level: 40, changeCount: 3 }
		];
		expect([10, 11, 40].map((level) => changeCountAt(level, { changeCounts }))).toEqual([2, 0, 3]);
	});
});
