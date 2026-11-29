import { describe, expect, it } from 'vitest';
import { LevelWatch } from './flash.ts';

describe('the watch on the level of the column', () => {
	it('tells no move at the first reading, then a move to each level other than the one before', () => {
		const levelWatch = new LevelWatch();
		expect([30, 30, 59, 59, 30].map((level) => levelWatch.hasMovedTo(level))).toEqual([
			false,
			false,
			true,
			false,
			true
		]);
	});
});
