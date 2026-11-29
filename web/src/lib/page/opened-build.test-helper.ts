// A build as the core gives it, for the tests that open one in the page, and the state of the page
// put back once they are done.

import type { ReadBuild, ShownChanges, ShownSkills } from '#lib/core.ts';
import { shownTab } from './build-tab.svelte.ts';
import { openBuilds } from './open-builds.svelte.ts';
import { popup } from './popup.svelte.ts';

/**
 * A build kept in a core of the tests, giving these changes and these skills at each level, which
 * throws as wasm-bindgen does once it is let go: a second `free`, or a level asked for after the
 * first.
 */
export function keptInTests(
	changesAt: (level: number) => ShownChanges = () => ({ changes: [], more: 0 }),
	skillsAt: (level: number) => ShownSkills = () => ({ skills: [] })
): ReadBuild['kept'] {
	let isFreed = false;
	const alive = (): void => {
		if (isFreed) {
			throw new Error('null pointer passed to rust');
		}
	};
	return {
		changesAt: (level) => {
			alive();
			return changesAt(level);
		},
		skillsAt: (level) => {
			alive();
			return skillsAt(level);
		},
		free: () => {
			alive();
			isFreed = true;
		}
	};
}

/**
 * A build of this key, named after it, from level 1 to 100, with these markers, holding nothing,
 * without a warning, and kept in a core of the tests: nothing changes at any of its levels.
 */
export function openedBuild(contentKey: string, markers: number[] = []): ReadBuild {
	return {
		contentKey,
		name: contentKey,
		author: undefined,
		ascendancy: undefined,
		description: undefined,
		guide: undefined,
		levels: { lowest: 1, highest: 100, markers, changeCounts: [], isSnapshot: false },
		totals: { passives: 0, skills: 0, supports: 0, hints: 0 },
		gemEntries: [],
		warnings: {
			invalidIntervals: [],
			supportsOutsideTheirSkill: [],
			crowdedLevels: [],
			ignoredEntries: []
		},
		kept: keptInTests()
	};
}

/**
 * Puts the state of the page back as a fresh page has it, for the `afterEach` of a test file: no
 * build open, no window open over the page, the Overview the tab shown.
 */
export function resetPageState(): void {
	for (const build of openBuilds.all) {
		openBuilds.close(build.contentKey);
	}
	popup.close();
	shownTab.show('overview');
}
