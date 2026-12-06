// What changes at a level of a build as the page reads it (specs.md, The level): along the tree of
// the game data once they are loaded, which tells the passives of an ascendancy apart, a group of
// their own; from the file alone until then, or when they can't load, those passives counted with
// their weapon set.

import type { ReadBuild, ShownChanges } from '#lib/core.ts';
import { type GameDataState, loadedGameData } from '#lib/page/game-data.svelte.ts';

/** What changes at `level` of a build, along the tree of the game data when they are loaded. */
export function changesAtLevel(
	kept: Pick<ReadBuild['kept'], 'changesAt' | 'changesAlongTheTree'>,
	level: number,
	gameData: GameDataState
): ShownChanges {
	const tree = loadedGameData(gameData)?.passiveTree;
	return tree === undefined ? kept.changesAt(level) : kept.changesAlongTheTree(tree.kept, level);
}
