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
 * The build of the bytes of a file, kept in the core, or why it is refused, and why a file is
 * refused from its size alone (see crates/wasm/src/read.rs), to call once `loadCore` has resolved.
 * A file that isn't a build is a result, never an exception. A build kept is asked for a whole
 * view of a level at a time, such as its changes, its skills or its inventory (see
 * crates/wasm/src/kept_build.rs, changes.rs, skills.rs and inventory.rs). An author's text
 * crosses as its pieces, each with its style, and whether the core cut it (see
 * crates/wasm/src/markup.rs). The passive tree is read once from the text of the `tree.json` of
 * the game data, which throws when the core can't read it, and kept in the core for as long as
 * the page lives (see crates/wasm/src/kept_tree.rs): what it draws without a build comes whole
 * from it, and what it draws for a build from the build, given the tree (see
 * crates/wasm/src/drawn_tree.rs), as are the passives of the build at a level and the points it
 * has spent there (see crates/wasm/src/tree_at_level.rs).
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
	type InventoryCell,
	type IgnoredEntryWarning,
	type InvalidIntervalWarning,
	type LevelChange,
	type LevelChangeCount,
	type LevelChangeCounts,
	type LinkArc,
	type ShownAuthorNotes,
	type ShownCell,
	type ShownCellHint,
	type ShownChanges,
	type ShownHeldLevels,
	type ShownHeldSince,
	type ShownInventory,
	type ShownSkill,
	type ShownSkills,
	type ShownSupport,
	type ShownUpcomingHint,
	type ShownUpcomingHints,
	type PassiveKind,
	type PassiveAtLevel,
	type PassiveOffer,
	type ShownPassiveOnItsCard,
	type PointsSpent,
	type TakenIn,
	type TakenState,
	type TreeAtLevel,
	type PassivesGroup,
	type PassivesNotDrawn,
	type ShownPassiveNotDrawn,
	type WhyNotDrawn,
	type MarkupColourName,
	type MarkupPiece,
	type MarkupStyle,
	type MarkupText,
	type ShownBuild,
	type RefusedFile,
	type SlotHint,
	type SupportOutsideItsSkillWarning,
	type WarnedEntry,
	type WrittenInterval
} from '#lib/wasm/pathweaver.js';

/**
 * A build the core has read: what the page shows of it, and the build kept in the core, asked for
 * a level (`changesAt`, `changesAlongTheTree`, `skillsAt`, `inventoryAt`, `upcomingHintsAfter`,
 * `treeAt`), for the changes of its levels along the tree (`changeCountsAlongTheTree`), for what
 * its tree draws (`drawnTree`), for the card of a passive on hover (`passiveOnItsCard`), for the
 * passives its tree doesn't draw (`passivesNotDrawn`), and let go once it closes (`free`).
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
		| 'free'
	>;
};
