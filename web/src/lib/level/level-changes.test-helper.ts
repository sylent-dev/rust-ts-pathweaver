// The changes of a level the tests of several files build alike.

import type { LevelChange } from '#lib/core.ts';

/** So many passives taken at a level, on the tree both weapon sets share. */
export function passivesTaken(count: number): LevelChange {
	return { kind: 'passivesTaken', group: 'shared', passiveCount: count };
}
