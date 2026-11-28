// The time a file takes to open in the page, read by the core through the bridge with its levels
// and its warnings, for the case that costs most of a file as large as the reading allows: the
// last case of crates/build-file/src/changes/large_files.rs, one passive with a note of 475 bytes
// on each of 1,900 entries, then the same passive alone at each level, so that each turn of the
// levels compares its notes whole on both its sides. Natively its levels are read in 23 ms (the
// measure of large_files.rs, the levels alone); in the module, two long strings compare much
// slower. The time runs from the bytes given to the core to the view of the build read, as the
// page opens a file. Run it with the core built for release, in Chromium, its numbers printed by
// the verbose reporter:
//
//     npm run wasm -- --release
//     VITE_MEASURE=1 npx vitest --run --project browser opening-cost --reporter=verbose
//
// Measured on 2026-11-28 (4i2b, its third review), headless Chromium on the owner's machine:
//
//     notes of 475 bytes: opened in 523 ms (522 to 543 over three runs)
//     notes of 6 bytes: opened in 13 ms
//
// The third review of 4i2 measured 0.42 s in the module under Node, with a probe thrown away
// since. Accepted by the owner on
// 2026-11-28: a file made to cost holds the page once, as it opens. A lead to cut it, the notes
// compared by a number of their own rather than by their text, is in docs/backlog.md.

import { describe, expect, it } from 'vitest';
import { KeptBuild, loadCore, readBuildFile } from '#lib/core.ts';

/**
 * The most entries of a build the core reads, `MAX_ENTRIES` of
 * crates/build-file/src/read_error.rs.
 */
const MAX_ENTRIES = 2000;

/** The levels a build covers, each with an entry of the passive alone. */
const LEVEL_COUNT = 100;

/**
 * A file of one passive with a note of `noteLengthInBytes` bytes on each of its entries, alike
 * but for their last five bytes, then the same passive alone at each level.
 */
function fileOfNotes(noteLengthInBytes: number): Uint8Array {
	const entryCountWithNotes = MAX_ENTRIES - LEVEL_COUNT;
	const commonStartOfTheNotes = 'n'.repeat(noteLengthInBytes - 5);
	const entriesWithNotes = Array.from({ length: entryCountWithNotes }, (_, entryNumber) => {
		const note = `${commonStartOfTheNotes}${String(entryNumber).padStart(5, '0')}`;
		return `{"id":"p","additional_text":"${note}"}`;
	});
	const entriesAtEachLevel = Array.from({ length: LEVEL_COUNT }, (_, levelIndex) => {
		const level = levelIndex + 1;
		return `{"id":"p","level_interval":[${String(level)},${String(level)}]}`;
	});
	const passiveEntriesJson = [...entriesWithNotes, ...entriesAtEachLevel].join(',');
	return new TextEncoder().encode(`{"name":"Large","passives":[${passiveEntriesJson}]}`);
}

/** The cases: notes as long as fit, and the same file of short notes to compare. */
const CASES = {
	'notes of 475 bytes': () => fileOfNotes(475),
	'notes of 6 bytes': () => fileOfNotes(6)
};

describe.skipIf(import.meta.env.VITE_MEASURE !== '1')('the files that cost most to open', () => {
	it('are opened in a time measured', { timeout: 600_000 }, async ({ annotate }) => {
		await loadCore();
		const measuredLines: string[] = [];
		for (const [caseName, fileOfTheCase] of Object.entries(CASES)) {
			const fileBytes = fileOfTheCase();
			const openingStart = performance.now();
			const keptOrRefused = readBuildFile(fileBytes);
			if (!(keptOrRefused instanceof KeptBuild)) {
				throw new Error(`${caseName}: refused`);
			}
			const shownBuild = keptOrRefused.shown;
			const openedInMilliseconds = performance.now() - openingStart;
			keptOrRefused.free();
			expect(shownBuild.name).toBe('Large');
			measuredLines.push(`${caseName}: opened in ${openedInMilliseconds.toFixed(0)} ms`);
		}
		await annotate(measuredLines.join('\n'));
		expect(measuredLines).toHaveLength(Object.keys(CASES).length);
	});
});
