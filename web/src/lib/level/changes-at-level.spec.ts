import { describe, expect, it } from 'vitest';
import type { KeptTree, ShownChanges } from '#lib/core.ts';
import { gameDataWith } from '#lib/game-data/game-data.test-helper.ts';
import { changesAtLevel } from './changes-at-level.ts';

/** The changes of a level, a group of passives of this kind and count. */
function taken(group: 'shared' | 'ascendancy', passiveCount: number): ShownChanges {
	return { changes: [{ kind: 'passivesTaken', group, passiveCount }], more: 0 };
}

/** A build kept whose changes at a level say whether the tree was given, and which one. */
function keptBuild(): Parameters<typeof changesAtLevel>[0] & { treesGiven: KeptTree[] } {
	const treesGiven: KeptTree[] = [];
	return {
		treesGiven,
		changesAt: (level) => taken('shared', level),
		changesAlongTheTree: (tree, level) => {
			treesGiven.push(tree);
			return taken('ascendancy', level);
		}
	};
}

describe('changesAtLevel', () => {
	it('reads the changes along the tree of the game data once they are loaded', () => {
		const gameData = gameDataWith();
		const kept = keptBuild();

		expect(changesAtLevel(kept, 30, { kind: 'loaded', gameData })).toEqual(taken('ascendancy', 30));
		expect(kept.treesGiven).toEqual([gameData.passiveTree.kept]);
	});

	it('reads them from the file alone while the game data load or when they could not', () => {
		const kept = keptBuild();

		expect(changesAtLevel(kept, 30, { kind: 'loading' })).toEqual(taken('shared', 30));
		expect(changesAtLevel(kept, 45, { kind: 'failed' })).toEqual(taken('shared', 45));
		expect(kept.treesGiven).toEqual([]);
	});
});
