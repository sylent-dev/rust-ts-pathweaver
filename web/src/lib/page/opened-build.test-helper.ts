// A build as the core gives it, for the tests that open one in the page.

import type {
	CharmsOfTheGame,
	ReadBuild,
	ShownChanges,
	ShownInventory,
	ShownSkills,
	ShownUpcomingHints
} from '#lib/core.ts';

/** What a build kept in a core of the tests gives at each level, nothing for what isn't given. */
export interface KeptInTests {
	changesAt?: (level: number) => ShownChanges;
	skillsAt?: (level: number) => ShownSkills;
	inventoryAt?: (level: number, charms: CharmsOfTheGame) => ShownInventory;
	upcomingHintsAfter?: (level: number, charms: CharmsOfTheGame) => ShownUpcomingHints;
}

/**
 * A build kept in a core of the tests, giving these changes, skills, inventory and upcoming hints at
 * each level, which throws as wasm-bindgen does once it is let go: a second `free`, or a level
 * asked for after the first.
 */
export function keptInTests({
	changesAt = () => ({ changes: [], more: 0 }),
	skillsAt = () => ({ skills: [] }),
	inventoryAt = () => ({ cells: [] }),
	upcomingHintsAfter = () => ({ hints: [] })
}: KeptInTests = {}): ReadBuild['kept'] {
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
		inventoryAt: (level, charms) => {
			alive();
			return inventoryAt(level, charms);
		},
		upcomingHintsAfter: (level, charms) => {
			alive();
			return upcomingHintsAfter(level, charms);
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
		hintEntries: [],
		warnings: {
			invalidIntervals: [],
			supportsOutsideTheirSkill: [],
			crowdedLevels: [],
			ignoredEntries: []
		},
		kept: keptInTests()
	};
}
