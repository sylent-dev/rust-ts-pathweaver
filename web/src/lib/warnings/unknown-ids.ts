// The ids of a build the game data don't know (specs.md, Unknown and invalid entries), which the
// page tells, the core having no game data: the ascendancy and the gems for now, the passives,
// the uniques and the slots with their game data (5, 6). A file made for another version of the
// game is the usual cause.

import type { GemEntry, OpenedBuild } from '#lib/core.ts';
import type { GameData } from '#lib/game-data/game-data.ts';

/** The ids of a build the game data don't know, each list in the order of the file. */
export interface UnknownIds {
	/**
	 * The id of its ascendancy when the game data don't know it; none when they do, or it has
	 * none.
	 */
	readonly unknownAscendancyId: string | undefined;
	/**
	 * Its gem entries whose gem the game data don't know, one per entry: a gem the file writes
	 * at several places is listed at each of them.
	 */
	readonly unknownGemEntries: readonly GemEntry[];
}

/**
 * The ids of a build the game data don't know. Only the gem entries the core reads are looked
 * up (`gemEntries`), never the entries of the file, so that an id ignored is never looked up nor
 * counted as unknown.
 */
export function unknownIdsOf(
	build: Pick<OpenedBuild, 'ascendancy' | 'gemEntries'>,
	gameData: GameData
): UnknownIds {
	const { ascendancy: ascendancyId } = build;
	const isAscendancyUnknown =
		ascendancyId !== undefined && gameData.ascendancy(ascendancyId) === undefined;
	return {
		unknownAscendancyId: isAscendancyUnknown ? ascendancyId : undefined,
		unknownGemEntries: build.gemEntries.filter(
			(gemEntry) => gameData.gem(gemEntry.id) === undefined
		)
	};
}
