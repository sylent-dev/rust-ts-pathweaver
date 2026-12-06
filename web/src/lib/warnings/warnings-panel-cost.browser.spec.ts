// The time the warnings of the file that has the most of them take to show (the second review of
// 4i3): a skill unknown with 1,999 supports unknown, each of an interval that can't be read, the
// most entries the core reads (`MAX_ENTRIES`), so 2,000 lines of Gems and 1,999 of Levels. The
// header counts them as it opens the build, and the About tab draws them. Run it with the core
// built for release, in Chromium, its numbers printed by the verbose reporter:
//
//     npm run wasm -- --release
//     VITE_MEASURE=1 npx vitest --run --project browser warnings-panel-cost --reporter=verbose
//
// Measured on 2026-11-29 (4i3, its second review), headless Chromium on the owner's machine:
//
//     3999 warnings: counted in 10 ms, the About tab drawn in 71 ms (71 to 75 over three runs)
//
// Nothing bounded: the header counts them without a delay one would see, and the About tab draws
// them as fast as the window of « N changes » draws its 200 lines.

import { flushSync, mount, unmount } from 'svelte';
import { describe, expect, it } from 'vitest';
import AboutTab from '#lib/about/AboutTab.svelte';
import { KeptBuild, loadCore, readBuildFile } from '#lib/core.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { pageWarningsPanelContent } from './warning-lines.ts';

/**
 * The most entries of a build the core reads, `MAX_ENTRIES` of
 * crates/build-file/src/read_error.rs.
 */
const MAX_ENTRIES = 2000;

/** A file of one skill unknown and as many supports unknown as the core reads, none readable. */
function fileOfTheMostWarnings(): Uint8Array {
	const supportCount = MAX_ENTRIES - 1;
	const supportsJson = Array.from(
		{ length: supportCount },
		(_, supportNumber) =>
			`{"id":"Gem/SupportGemUnknown${String(supportNumber)}","level_interval":130}`
	).join(',');
	return new TextEncoder().encode(
		`{"name":"Warned","skills":[{"id":"Gem/SkillGemUnknown","support_skills":[${supportsJson}]}]}`
	);
}

describe.skipIf(import.meta.env.VITE_MEASURE !== '1')('the most warnings a file can have', () => {
	it('are counted and drawn in a time measured', { timeout: 600_000 }, async ({ annotate }) => {
		await loadCore();
		await pageGameData.load();
		const keptOrRefused = readBuildFile(fileOfTheMostWarnings());
		if (!(keptOrRefused instanceof KeptBuild)) {
			throw new Error('refused');
		}
		const shownBuild = { ...keptOrRefused.shown, kept: keptOrRefused };

		const countingStart = performance.now();
		const { warningCount } = pageWarningsPanelContent(shownBuild);
		const countedInMilliseconds = performance.now() - countingStart;

		const drawingStart = performance.now();
		const mountedAboutTab = mount(AboutTab, {
			target: document.body,
			props: { build: shownBuild }
		});
		flushSync();
		const drawnLineCount = document.querySelectorAll('.warnings .line').length;
		const drawnInMilliseconds = performance.now() - drawingStart;
		void unmount(mountedAboutTab);
		keptOrRefused.free();

		expect([warningCount, drawnLineCount]).toEqual([3999, 3999]);
		await annotate(
			`${String(warningCount)} warnings: counted in ${countedInMilliseconds.toFixed(0)} ms, ` +
				`the About tab drawn in ${drawnInMilliseconds.toFixed(0)} ms`
		);
	});
});
