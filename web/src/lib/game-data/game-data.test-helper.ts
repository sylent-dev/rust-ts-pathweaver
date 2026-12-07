// What the tests that write game data of their own share: game data that know nothing, to which
// a test gives what it reads, a passive tree kept that draws nothing, and a passive drawn.

import { readTree, type DrawnPassive, type KeptTree } from '#lib/core.ts';
import { GAME_VERSION } from './format.ts';
import type { GameData } from './game-data.ts';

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
