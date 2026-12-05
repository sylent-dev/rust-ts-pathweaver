// What the tests that write game data of their own share: game data that know nothing, to which
// a test gives what it reads.

import type { GameData } from './game-data.ts';

/**
 * Game data of 0.5.5 that know nothing, no gem, no item and a passive tree without a passive, but
 * what a test gives them.
 */
export function gameDataWith(known: Partial<GameData> = {}): GameData {
	return {
		version: '0.5.5',
		charms: { bases: [], uniques: [] },
		passiveTree: {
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
