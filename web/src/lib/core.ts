// The core of Pathweaver, compiled to WebAssembly by `npm run wasm` (see
// scripts/build-wasm.ts).

import init, { type KeptBuild, type ShownBuild } from '#lib/wasm/pathweaver.js';

/**
 * Loads the WebAssembly module, fetched once whatever the number of calls. A failure is written
 * to the console with its cause, then passed on to the page, which says it.
 */
export async function loadCore(): Promise<void> {
	try {
		await init();
	} catch (error) {
		console.error('core: the WebAssembly module could not load', error);
		throw error;
	}
}

/**
 * The functions and the types the bridge exports, each from a module of crates/wasm/src/ (its
 * lib.rs says how the types are named), to call once `loadCore` has resolved. A file that isn't a build is a
 * result (`RefusedFile`), never an exception; a `tree.json` the core can't read throws, since it
 * is a file of Pathweaver. The build and the passive tree read are kept in the core (`KeptBuild`,
 * `KeptTree`), and a build is asked for a whole view of a level at a time.
 */
export {
	KeptBuild,
	KeptTree,
	readBuildFile,
	readTree,
	refusedBySize,
	type BuildGuide,
	type BuildWarnings,
	type CharmsOfTheGame,
	type DrawnLink,
	type DrawnPassive,
	type DrawnTree,
	type FirstAndLastLevels,
	type GemEntry,
	type HintEntry,
	type HintedItem,
	type IgnoredEntryWarning,
	type InvalidIntervalWarning,
	type InventoryCell,
	type LevelChange,
	type LevelChangeCount,
	type LevelChangeCounts,
	type LinkArc,
	type MarkupColourName,
	type MarkupPiece,
	type MarkupStyle,
	type MarkupText,
	type PassiveAtLevel,
	type PassiveGroup,
	type PassiveKind,
	type PassiveOffer,
	type PassivesNotDrawn,
	type PointsSpent,
	type RefusedFile,
	type ShownAuthorNotes,
	type ShownBuild,
	type ShownCell,
	type ShownCellHint,
	type ShownChanges,
	type ShownHeldLevels,
	type ShownHeldSince,
	type ShownInventory,
	type ShownPassiveNotDrawn,
	type ShownPassiveOnItsCard,
	type ShownSkill,
	type ShownSkills,
	type ShownSupport,
	type ShownUpcomingHint,
	type ShownUpcomingHints,
	type SlotHint,
	type SupportOutsideItsSkillWarning,
	type TakenIn,
	type TakenState,
	type TreeAtLevel,
	type WarnedEntry,
	type WhyNotDrawn,
	type WrittenInterval
} from '#lib/wasm/pathweaver.js';

/**
 * A build the core has read: what the page shows of it, and the build kept in the core, of which
 * the page calls these methods alone, then lets it go once its tab closes (`free`).
 */
export type ReadBuild = ShownBuild & {
	readonly kept: Pick<
		KeptBuild,
		| 'changesAt'
		| 'changesAlongTheTree'
		| 'changeCountsAlongTheTree'
		| 'skillsAt'
		| 'inventoryAt'
		| 'upcomingHintsAfter'
		| 'drawnTree'
		| 'treeAt'
		| 'passiveOnItsCard'
		| 'passivesNotDrawn'
		| 'fileName'
		| 'fileBytes'
		| 'free'
	>;
};
