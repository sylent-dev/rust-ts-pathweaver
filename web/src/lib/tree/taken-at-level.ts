// How the build takes each passive the tree draws at the level, by its place among them: the one
// index that the panel of the tree (TreePanel.svelte) derives from the passives of the build at
// the level, and that the drawing, the pointer, the card and the view that fits the build read.

import type { DrawnTree, PassiveAtLevel, TreeAtLevel } from '#lib/core.ts';

/**
 * How the build takes each passive drawn at the level, by its place among them: none for one it
 * doesn't take, before nor after.
 */
export type TakenAtLevel = readonly (PassiveAtLevel | undefined)[];

/** How the build takes each passive drawn at the level, by its place among them. */
export function takenAtLevelOf(drawn: DrawnTree, atLevel: TreeAtLevel): TakenAtLevel {
	const takenAtLevel: (PassiveAtLevel | undefined)[] = drawn.passives.map(() => undefined);
	for (const passive of atLevel.passives) {
		takenAtLevel[passive.drawnPlace] = passive;
	}
	return takenAtLevel;
}
