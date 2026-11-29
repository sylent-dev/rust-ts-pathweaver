// A gem looked up in the game data of the page, which its mark shows: the gem they know, a gem they
// don't know, or nothing yet while they load or when they failed to, so that a gem is never told
// unknown before it was looked up.

import type { Gem } from '#lib/game-data/format.ts';
import type { GameDataState } from '#lib/page/game-data.svelte.ts';

/**
 * What the game data say of a gem: the gem (or what a part of the page reads of it), `unknown`, or
 * `not-looked-up` without game data.
 */
export type LookedUpGem<KnownGem = Gem> = KnownGem | 'unknown' | 'not-looked-up';

/** A gem of this id, looked up in the game data as their load stands. */
export function lookUpGem(id: string, gameData: GameDataState): LookedUpGem {
	switch (gameData.kind) {
		case 'loaded':
			return gameData.gameData.gem(id) ?? 'unknown';
		case 'loading':
		case 'failed':
			return 'not-looked-up';
	}
}

/** The gem the game data know, none for one they don't know or not looked up. */
export function knownGem<KnownGem>(gem: LookedUpGem<KnownGem>): KnownGem | undefined {
	return typeof gem === 'string' ? undefined : gem;
}
