// What the tests of the game data share: the files of the version of the page as they are
// committed, and, for the tests that write game data of their own, game data that know nothing, to
// which a test gives what it reads, a passive tree kept that draws nothing, and a passive drawn.

import { readTree, type DrawnPassive, type KeptTree } from '#lib/core.ts';
import { GAME_VERSION } from './format.ts';
import type { GameData } from './game-data.ts';

/**
 * The file of the version of the page among those a glob of `src/lib/game-data/` found, by its
 * path in the version: a test reads the files of {@link GAME_VERSION}, so that a new version of the
 * game data changes that constant alone.
 */
export function fileOfTheVersion<File>(
	files: Record<string, File>,
	pathInTheVersion: string
): File {
	const file = files[`./${GAME_VERSION}/${pathInTheVersion}`];
	if (file === undefined) {
		throw new Error(`no ${pathInTheVersion} in the game data of ${GAME_VERSION}`);
	}
	return file;
}

/**
 * A tree kept in the core, read by it, that has no passive: it draws nothing, for a build or
 * without one. A real one, since the core checks the class of the tree a build is given (the
 * core is loaded before each file of the tests: vite.config.ts).
 */
export function keptTreeInTests(): KeptTree {
	return readTree('{"passives":{},"links":[],"classes":{}}');
}

/** What a test writes of a passive drawn: where it is, its kind and its icon. */
export type PlacedPassive = Pick<DrawnPassive, 'x' | 'y' | 'kind' | 'iconIndex'>;

/** A passive drawn as the game offers it to every build, under texts no passive of the game has. */
export function passiveOfEveryBuild(placed: PlacedPassive): DrawnPassive {
	return { ...placed, textsId: 'passive_of_the_tests', offer: 'everyBuild' };
}

/**
 * Game data of the version of the page that know nothing, no gem, no item, no text of a passive
 * and a passive tree without a passive, but what a test gives them.
 */
export function gameDataWith(known: Partial<GameData> = {}): GameData {
	return {
		version: GAME_VERSION,
		charms: { bases: [], uniques: [] },
		passiveTree: {
			kept: keptTreeInTests(),
			drawn: { passives: [], links: [] },
			sheets: { scale: 0.5, icons: [], frames: {} },
			sheetAddresses: {
				icons: '/icons.webp',
				greyedIcons: '/icons-greyed.webp',
				frames: '/frames.webp'
			}
		},
		gem: () => undefined,
		ascendancy: () => undefined,
		passiveText: () => undefined,
		portrait: () => undefined,
		gemIcon: () => undefined,
		item: () => undefined,
		itemImage: () => undefined,
		...known
	};
}
