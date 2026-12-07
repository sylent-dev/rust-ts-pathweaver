// The changes of a build as the page reads them (specs.md, The level): along the tree of the game
// data once they are loaded, which tells the passives of an ascendancy apart, a group of their
// own; from the file alone until then, or when they can't load, those passives counted with their
// weapon set.

import type { ReadBuild, ShownChanges } from '#lib/core.ts';
import { type GameDataState, loadedGameData } from '#lib/page/game-data.svelte.ts';
import type { TrackLevels } from './level-track.ts';

/** What changes at `level` of a build, along the tree of the game data when they are loaded. */
export function changesAtLevel(
	kept: Pick<ReadBuild['kept'], 'changesAt' | 'changesAlongTheTree'>,
	level: number,
	gameData: GameDataState
): ShownChanges {
	const tree = loadedGameData(gameData)?.passiveTree;
	return tree === undefined ? kept.changesAt(level) : kept.changesAlongTheTree(tree.kept, level);
}

/**
 * The levels of a build as the file gives them (`levels`), but the count of the changes of each
 * along the tree of the game data when they are loaded; its markers the same either way, since
 * passives taken make none. Read from every level of the build at once: to ask again only when
 * the build or the game data change.
 */
export function levelsAlongTheTree(
	build: Pick<ReadBuild, 'levels'> & {
		kept: Pick<ReadBuild['kept'], 'changeCountsAlongTheTree'>;
	},
	gameData: GameDataState
): TrackLevels {
	const tree = loadedGameData(gameData)?.passiveTree;
	if (tree === undefined) {
		return build.levels;
	}
	return { ...build.levels, changeCounts: build.kept.changeCountsAlongTheTree(tree.kept).counts };
}
