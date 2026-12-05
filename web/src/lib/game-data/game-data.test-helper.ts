// What the tests that write game data of their own share: the part of them no test of a lookup
// reads.

import type { TreeOfTheGame } from './game-data.ts';

/** A passive tree without a passive, for game data whose tree a test doesn't read. */
export const TREE_WITHOUT_A_PASSIVE: TreeOfTheGame = {
	drawn: { passives: [], links: [] },
	sheets: { scale: 0.5, icons: [], frames: {} },
	sheetAddresses: {
		icons: '/icons.webp',
		greyedIcons: '/icons-greyed.webp',
		frames: '/frames.webp'
	}
};
