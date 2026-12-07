import { describe, expect, it } from 'vitest';
import type { KeptTree, ShownChanges } from '#lib/core.ts';
import { gameDataWith } from '#lib/game-data/game-data.test-helper.ts';
import { changesAtLevel, levelsAlongTheTree } from './along-the-tree.ts';
import type { TrackLevels } from './level-track.ts';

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

describe('levelsAlongTheTree', () => {
	/** Levels of the file, a marker at 40, which counts 2 changes at 30 and 1 at 40. */
	const levelsOfTheFile: TrackLevels = {
		lowest: 1,
		highest: 100,
		markers: [40],
		changeCounts: [
			{ level: 30, changeCount: 2 },
			{ level: 40, changeCount: 1 }
		],
		isSnapshot: false
	};
	/** A build whose counts along the tree count one more at 30, and the trees given. */
	function build(): Parameters<typeof levelsAlongTheTree>[0] & { treesGiven: KeptTree[] } {
		const treesGiven: KeptTree[] = [];
		return {
			treesGiven,
			levels: levelsOfTheFile,
			kept: {
				changeCountsAlongTheTree: (tree) => {
					treesGiven.push(tree);
					return {
						counts: [
							{ level: 30, changeCount: 3 },
							{ level: 40, changeCount: 1 }
						]
					};
				}
			}
		};
	}

	it('counts the changes along the tree of the game data once they are loaded', () => {
		const gameData = gameDataWith();
		const opened = build();

		expect(levelsAlongTheTree(opened, { kind: 'loaded', gameData })).toEqual({
			...levelsOfTheFile,
			changeCounts: [
				{ level: 30, changeCount: 3 },
				{ level: 40, changeCount: 1 }
			]
		});
		expect(opened.treesGiven).toEqual([gameData.passiveTree.kept]);
	});

	it('gives the levels of the file while the game data load or when they could not', () => {
		const opened = build();

		expect(levelsAlongTheTree(opened, { kind: 'loading' })).toBe(levelsOfTheFile);
		expect(levelsAlongTheTree(opened, { kind: 'failed' })).toBe(levelsOfTheFile);
		expect(opened.treesGiven).toEqual([]);
	});
});
