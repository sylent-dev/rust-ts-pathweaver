// The core of Pathweaver, compiled to WebAssembly by `npm run wasm` (see
// scripts/build-wasm.ts).

import init, { type KeptBuild, type OpenedBuild } from '#lib/wasm/pathweaver.js';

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
 * view of a level at a time, such as its changes or its skills (see crates/wasm/src/kept_build.rs,
 * changes.rs and skills.rs). An author's text crosses as its pieces, each with its style, and
 * whether the core cut it (see crates/wasm/src/markup.rs).
 */
export {
	KeptBuild,
	readBuildFile,
	refusedBySize,
	type BuildGuide,
	type BuildWarnings,
	type FirstAndLastLevels,
	type GemHeldLevels,
	type GemEntry,
	type HintedItem,
	type IgnoredEntryWarning,
	type InvalidIntervalWarning,
	type LevelChange,
	type LevelChangeCount,
	type ShownAuthorNotes,
	type ShownChanges,
	type ShownSkill,
	type ShownSkills,
	type ShownSupport,
	type PassivesWeaponSet,
	type MarkupColourName,
	type MarkupPiece,
	type MarkupStyle,
	type MarkupText,
	type OpenedBuild,
	type RefusedFile,
	type SlotHint,
	type SupportOutsideItsSkillWarning,
	type WarnedEntry,
	type WrittenInterval
} from '#lib/wasm/pathweaver.js';

/**
 * A build the core has read: what the page shows of it, and the build kept in the core, asked for
 * a level (`changesAt`, `skillsAt`) and let go once it closes (`free`).
 */
export type ReadBuild = OpenedBuild & {
	readonly kept: Pick<KeptBuild, 'changesAt' | 'skillsAt' | 'free'>;
};
