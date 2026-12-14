// A build as the core gives it, for the tests that open one in the page.

import type {
	CharmsOfTheGame,
	DrawnTree,
	KeptTree,
	LevelChangeCounts,
	PassiveAtLevel,
	PassivesNotDrawn,
	ReadBuild,
	ShownChanges,
	ShownInventory,
	ShownPassiveOnItsCard,
	ShownSkills,
	ShownUpcomingHints,
	TreeAtLevel
} from '#lib/core.ts';

/** What a build kept in a core of the tests gives at each level, nothing for what isn't given. */
export interface KeptInTests {
	changesAt?: (level: number) => ShownChanges;
	changesAlongTheTree?: (tree: KeptTree, level: number) => ShownChanges;
	changeCountsAlongTheTree?: (tree: KeptTree) => LevelChangeCounts;
	skillsAt?: (level: number) => ShownSkills;
	inventoryAt?: (level: number, charms: CharmsOfTheGame) => ShownInventory;
	upcomingHintsAfter?: (level: number, charms: CharmsOfTheGame) => ShownUpcomingHints;
	drawnTree?: (tree: KeptTree) => DrawnTree;
	treeAt?: (tree: KeptTree, level: number) => TreeAtLevel;
	passiveOnItsCard?: (tree: KeptTree, drawnPlace: number, level: number) => ShownPassiveOnItsCard;
	passivesNotDrawn?: (tree: KeptTree) => PassivesNotDrawn;
	fileName?: (untitledName: string) => string;
	fileBytes?: () => Uint8Array;
}

/** A build that takes no passive at any level, with the eight points of ascendancy of the game. */
export function noPassiveAt(): TreeAtLevel {
	return {
		passives: [],
		pointsSpent: { shared: 0, firstSet: 0, secondSet: 0, ascendancy: 0, ascendancyPoints: 8 }
	};
}

/** A passive the build takes at the level, held since a level, in these weapon sets (both). */
export function passiveTaken({
	drawnPlace,
	heldSince,
	weaponSets = 'bothSets'
}: {
	drawnPlace: number;
	heldSince: number;
	weaponSets?: PassiveAtLevel['weaponSets'];
}): PassiveAtLevel {
	return { drawnPlace, state: 'taken', weaponSets, heldSince };
}

/** A passive the build takes after the level, in these weapon sets (both). */
export function passiveTakenLater({
	drawnPlace,
	weaponSets = 'bothSets'
}: {
	drawnPlace: number;
	weaponSets?: PassiveAtLevel['weaponSets'];
}): PassiveAtLevel {
	return { drawnPlace, state: 'takenLater', weaponSets, heldSince: undefined };
}

/**
 * A build kept in a core of the tests, giving these changes (along the tree, by default those of
 * the file) and counts of changes along the tree (by default, none), skills, inventory, upcoming
 * hints and passives at each level, the tree it draws (by default, what the tree draws without a
 * build), the card of a passive (by default, not taken) and the passives its tree doesn't draw
 * (by default, none), the name and the bytes of its file (by default, `A build of the tests.build`
 * and none), which throws as wasm-bindgen does once it is let go: a second `free`, or a
 * level asked for after the first.
 */
export function keptInTests({
	changesAt = () => ({ changes: [], more: 0 }),
	changesAlongTheTree = (_tree, level) => changesAt(level),
	changeCountsAlongTheTree = () => ({ counts: [] }),
	skillsAt = () => ({ skills: [] }),
	inventoryAt = () => ({ cells: [] }),
	upcomingHintsAfter = () => ({ hints: [] }),
	drawnTree = (tree) => tree.drawnWithoutABuild(),
	treeAt = noPassiveAt,
	passiveOnItsCard = () => ({ kind: 'notTaken' }),
	passivesNotDrawn = () => ({ passives: [] }),
	fileName = () => 'A build of the tests.build',
	fileBytes = () => new Uint8Array()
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
		changesAlongTheTree: (tree, level) => {
			alive();
			return changesAlongTheTree(tree, level);
		},
		changeCountsAlongTheTree: (tree) => {
			alive();
			return changeCountsAlongTheTree(tree);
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
		drawnTree: (tree) => {
			alive();
			return drawnTree(tree);
		},
		treeAt: (tree, level) => {
			alive();
			return treeAt(tree, level);
		},
		passiveOnItsCard: (tree, drawnPlace, level) => {
			alive();
			return passiveOnItsCard(tree, drawnPlace, level);
		},
		passivesNotDrawn: (tree) => {
			alive();
			return passivesNotDrawn(tree);
		},
		fileName: (untitledName) => {
			alive();
			return fileName(untitledName);
		},
		fileBytes: () => {
			alive();
			return fileBytes();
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
		fileSizeInBytes: 0,
		warnings: {
			invalidIntervals: [],
			supportsOutsideTheirSkill: [],
			crowdedLevels: [],
			ignoredEntries: []
		},
		kept: keptInTests()
	};
}
