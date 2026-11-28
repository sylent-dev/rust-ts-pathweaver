// The time the window of « N changes » takes at the levels that change most, in files as large as
// the reading allows (MAX_BYTES, 1 MB, and MAX_ENTRIES, 2,000 entries): from the click on
// « N changes » to the next frame, its lines asked of the core and drawn. A file of a stranger
// may be made to cost, and the core and the page share the main thread. Run it with the core
// built for release, in Chromium:
//
//     npm run wasm -- --release
//     VITE_MEASURE=1 npx vitest --run --project browser level-changes-cost
//
// Measured on 2026-11-28 (4h4, its review), headless Chromium on the owner's machine, the page of
// the tests, every line drawn:
//
//     supports onto a skill: 139,797 lines, drawn 8,440 ms, closed 639 ms
//     hints: 14,038 lines, drawn 1,023 ms, closed 80 ms
//
// The levels of the corpus change 27 things at most.
//
// Since 4h5 the window draws 200 lines at most (`CHANGES_SHOWN` of crates/build-file/src/changes.rs),
// the core counting the others. Measured on 2026-11-28, the same way:
//
//     supports onto a skill: 200 lines, drawn 85 ms, closed 2 ms (the core reads the 139,797
//         changes of the level, 84 ms natively, before it keeps 200)
//     hints: 200 lines, drawn 25 ms, closed 1 ms
//
// Since 4i2b a build holds 2,000 entries at most (`MAX_ENTRIES`), its level 2 changing 1,997
// supports or 1,999 hints. Measured on 2026-11-28, the same way:
//
//     supports onto a skill: 200 lines, drawn 26 ms, closed 2 ms
//     hints: 200 lines, drawn 17 ms, closed 1 ms

import { flushSync, mount, unmount } from 'svelte';
import { describe, expect, it } from 'vitest';
import { KeptBuild, loadCore, readBuildFile } from '#lib/core.ts';
import { openBuilds } from '#lib/page/open-builds.svelte.ts';
import { popup } from '#lib/page/popup.svelte.ts';
import '#lib/style/tokens.css';
import '#lib/style/base.css';
import LevelBand from './LevelBand.svelte';

/** The largest file the core reads, `MAX_BYTES` of crates/build-file/src/read_error.rs. */
const MAX_BYTES = 1_048_576;

/**
 * The most entries of a build the core reads, `MAX_ENTRIES` of
 * crates/build-file/src/read_error.rs.
 */
const MAX_ENTRIES = 2000;

/**
 * A file as large as the reading allows, `entryOfNumber(number)` written again and again inside,
 * one entry each, beside the `entryCountOfTheOpening` its opening writes.
 */
function fileOf(
	opening: string,
	entryCountOfTheOpening: number,
	closing: string,
	entryOfNumber: (number: number) => string
): Uint8Array {
	const entriesWritten: string[] = [];
	let length = opening.length + closing.length;
	for (let number = 0; number < MAX_ENTRIES - entryCountOfTheOpening; number += 1) {
		const nextEntry = entryOfNumber(number);
		if (length + nextEntry.length + 1 > MAX_BYTES) {
			break;
		}
		entriesWritten.push(nextEntry);
		length += nextEntry.length + 1;
	}
	return new TextEncoder().encode(opening + entriesWritten.join(',') + closing);
}

/**
 * The cases, each a level 2 where as many things change as fit in the file: supports that come
 * onto a skill already there (the seventeenth case of crates/build-file/src/changes/large_files.rs),
 * one line each; hints that come, one line each.
 */
const CASES = {
	'supports onto a skill': () =>
		fileOf(
			'{"name":"Large","passives":["p"],"skills":["s",{"id":"s","level_interval":[2,50],"support_skills":[',
			3,
			']}]}',
			(number) => `"${number.toString(16)}"`
		),
	hints: () =>
		fileOf(
			'{"name":"Large","passives":["p"],"inventory_slots":[',
			1,
			']}',
			(number) =>
				`{"inventory_id":"Ring1","level_interval":[2,100],"additional_text":"${number.toString(16)}"}`
		)
};

/** The next frame drawn. */
function nextFrame(): Promise<void> {
	return new Promise((resolve) => {
		requestAnimationFrame(() => {
			setTimeout(resolve);
		});
	});
}

describe.skipIf(import.meta.env.VITE_MEASURE !== '1')(
	'the window of the levels that change most',
	() => {
		it('is drawn in a time measured', { timeout: 600_000 }, async ({ annotate }) => {
			await loadCore();
			const lines: string[] = [];
			for (const [name, file] of Object.entries(CASES)) {
				const read = readBuildFile(file());
				if (!(read instanceof KeptBuild)) {
					throw new Error(`${name}: refused`);
				}
				const build = { ...read.shown, kept: read };
				openBuilds.open(build);
				openBuilds.showLevel(2);
				const band = mount(LevelBand, { target: document.body, props: { build } });
				flushSync();
				const start = performance.now();
				popup.toggle('level-changes');
				flushSync();
				await nextFrame();
				const drawn = performance.now() - start;
				const shown = document.querySelectorAll('[role="dialog"] li').length;
				const closeStart = performance.now();
				popup.close();
				flushSync();
				const closed = performance.now() - closeStart;
				void unmount(band);
				openBuilds.close(build.contentKey);
				lines.push(
					`${name}: ${String(shown)} lines, drawn ${drawn.toFixed(0)} ms, closed ${closed.toFixed(0)} ms`
				);
			}
			await annotate(lines.join('\n'));
			expect(lines).toHaveLength(Object.keys(CASES).length);
		});
	}
);
