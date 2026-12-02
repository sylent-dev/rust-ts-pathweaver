// The builds, gem entries and hint entries the tests of the warnings share.

import type {
	BuildWarnings,
	FirstAndLastLevels,
	GemEntry,
	HintedItem,
	HintEntry,
	ShownBuild
} from '#lib/core.ts';
import { openedBuild } from '#lib/page/opened-build.test-helper.ts';
import type { WarnedBuild } from './warning-lines.ts';

/** A skill the game data of 0.5.5 know. */
export const BONESHATTER_ID = 'Metadata/Items/Gems/SkillGemBoneshatter';
/** Rolling Slam in the folder where the game data of 0.5.5 don't know it (they know `Gems/`). */
export const ROLLING_SLAM_OF_ANOTHER_FOLDER_ID = 'Metadata/Items/Gem/SkillGemRollingSlam';
/** Brink in the folder where the game data of 0.5.5 don't know it (they know `Gem/`). */
export const BRINK_OF_ANOTHER_FOLDER_ID = 'Metadata/Items/Gems/SupportGemBrink';

/** Every level, which an entry without a `level_interval` applies at. */
const EVERY_LEVEL: FirstAndLastLevels = { first: 1, last: 100 };

/**
 * The levels of an entry: its own, every level by default, or none for an invalid interval
 * (a word rather than `undefined`, which would give the default).
 */
type OwnLevels = FirstAndLastLevels | 'invalidInterval';

/** The levels an entry crosses the bridge with. */
function ownLevelsOf(ownLevels: OwnLevels): FirstAndLastLevels | undefined {
	return ownLevels === 'invalidInterval' ? undefined : ownLevels;
}

/** The gem entry of a skill of these levels. */
export function skillGemEntry(id: string, ownLevels: OwnLevels = EVERY_LEVEL): GemEntry {
	return { id, supportedSkillId: undefined, ownLevels: ownLevelsOf(ownLevels) };
}

/** The gem entry of a support on this skill, of these levels of its own. */
export function supportGemEntry(
	id: string,
	supportedSkillId: string,
	ownLevels: OwnLevels = EVERY_LEVEL
): GemEntry {
	return { id, supportedSkillId, ownLevels: ownLevelsOf(ownLevels) };
}

/** The entry of a hint of a slot of the game, of these levels of its own. */
export function hintEntry(
	slot: string,
	item: HintedItem,
	ownLevels: OwnLevels = EVERY_LEVEL
): HintEntry {
	return { hint: { slot, item }, isSlotKnown: true, ownLevels: ownLevelsOf(ownLevels) };
}

/**
 * A build without an ascendancy, of these gem entries and these warnings of the core, the others
 * none.
 */
export function buildWithWarnings(
	gemEntries: GemEntry[],
	warningsOfTheCore: Partial<BuildWarnings> = {}
): ShownBuild {
	const build = openedBuild('key');
	return { ...build, gemEntries, warnings: { ...build.warnings, ...warningsOfTheCore } };
}

/** A build of a known ascendancy, of these gem entries and these warnings of the core. */
export function warnedBuild(
	gemEntries: GemEntry[],
	warningsOfTheCore: Partial<BuildWarnings> = {}
): WarnedBuild {
	return { ...buildWithWarnings(gemEntries, warningsOfTheCore), ascendancy: 'Witch3b' };
}
