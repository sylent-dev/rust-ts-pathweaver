// The ids of a build the game data don't know (specs.md, Unknown and invalid entries), which the
// page tells, the core having no game data: the ascendancy, the gems and the uniques, and the
// slots the game doesn't have, which the core tells. The passives the tree doesn't have, the core
// tells along the tree (`passivesNotDrawn`). A file made for another version of the game is the
// usual cause.

import type { GemEntry, HintEntry, ShownBuild } from '#lib/core.ts';
import { type GameData, unknownUnique } from '#lib/game-data/game-data.ts';

/** A hint entry whose unique the game data don't know. */
export interface UnknownUniqueEntry {
	/** The name of the unique, as the core gives it. */
	readonly uniqueName: string;
	/** The `inventory_id` of its slot. */
	readonly slot: string;
	readonly ownLevels: HintEntry['ownLevels'];
}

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
	/** Its hint entries whose unique the game data don't know, one per entry. */
	readonly unknownUniqueEntries: readonly UnknownUniqueEntry[];
	/** Its hint entries for a slot the game doesn't have, one per entry. */
	readonly unknownSlotEntries: readonly HintEntry[];
}

/**
 * The ids of a build the game data don't know. Only the entries the core reads are looked up
 * (`gemEntries`, `hintEntries`), never the entries of the file, so that an id ignored is never
 * looked up nor counted as unknown. A hint without a unique names a base or a free text of its
 * author, never unknown: « Any Belt » is drawn as words (specs.md, Window layout).
 */
export function unknownIdsOf(
	build: Pick<ShownBuild, 'ascendancy' | 'gemEntries' | 'hintEntries'>,
	gameData: GameData
): UnknownIds {
	const { ascendancy: ascendancyId } = build;
	const isAscendancyUnknown =
		ascendancyId !== undefined && gameData.ascendancy(ascendancyId) === undefined;
	return {
		unknownAscendancyId: isAscendancyUnknown ? ascendancyId : undefined,
		unknownGemEntries: build.gemEntries.filter(
			(gemEntry) => gameData.gem(gemEntry.id) === undefined
		),
		unknownUniqueEntries: build.hintEntries.flatMap(({ hint, ownLevels }) => {
			const unique = unknownUnique(hint.item, gameData);
			return unique === undefined ? [] : [{ uniqueName: unique.name, slot: hint.slot, ownLevels }];
		}),
		unknownSlotEntries: build.hintEntries.filter(({ isSlotKnown }) => !isSlotKnown)
	};
}
