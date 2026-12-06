// What the tests that write game data of their own share: game data that know nothing, to which
// a test gives what it reads, a passive tree kept that draws nothing, and a passive drawn.

import type { DrawnPassive, KeptTree } from '#lib/core.ts';
import type { GameData } from './game-data.ts';

/**
 * A tree kept in the core as a test stands in for it: it draws nothing, and is only handed to
 * the builds kept beside it.
 */
export function keptTreeInTests(): KeptTree {
	return {
		drawnWithoutABuild: { passives: [], links: [] },
		free: () => {},
		[Symbol.dispose]: () => {}
	};
}

/** What a test writes of a passive drawn: where it is, its kind and its icon. */
export type PlacedPassive = Pick<DrawnPassive, 'x' | 'y' | 'kind' | 'iconIndex'>;

/** A passive drawn as the game offers it to every build, under texts no passive of the game has. */
export function passiveOfEveryBuild(placed: PlacedPassive): DrawnPassive {
	return { ...placed, textsId: 'passive_of_the_tests', offer: 'everyBuild' };
}

/**
 * Game data of 0.5.5 that know nothing, no gem, no item and a passive tree without a passive, but
 * what a test gives them.
 */
export function gameDataWith(known: Partial<GameData> = {}): GameData {
	return {
		version: '0.5.5',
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
		portrait: () => undefined,
		gemIcon: () => undefined,
		item: () => undefined,
		itemImage: () => undefined,
		...known
	};
}
