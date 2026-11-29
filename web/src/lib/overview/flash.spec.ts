import { describe, expect, it } from 'vitest';
import { LevelChanges } from './flash.ts';

describe('the changes of the level of the column', () => {
	it('are none at the first reading, then each level other than the one before', () => {
		const changes = new LevelChanges();
		expect([30, 30, 59, 59, 30].map((level) => changes.isChangedTo(level))).toEqual([
			false,
			false,
			true,
			false,
			true
		]);
	});
});
