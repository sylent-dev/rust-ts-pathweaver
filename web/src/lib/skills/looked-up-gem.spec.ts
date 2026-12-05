import { describe, expect, it } from 'vitest';
import type { Gem } from '#lib/game-data/format.ts';
import { TREE_WITHOUT_A_PASSIVE } from '#lib/game-data/game-data.test-helper.ts';
import type { GameDataState } from '#lib/page/game-data.svelte.ts';
import { knownGem, lookUpGem } from './looked-up-gem.ts';

const COMET: Gem = { name: 'Comet', kind: 'skill', attributes: ['intelligence'], tags: [] };
const LOADED: GameDataState = {
	kind: 'loaded',
	gameData: {
		version: '0.5.5',
		charms: { bases: [], uniques: [] },
		passiveTree: TREE_WITHOUT_A_PASSIVE,
		gem: (id) => (id === 'Comet' ? COMET : undefined),
		ascendancy: () => undefined,
		portrait: () => undefined,
		gemIcon: () => undefined,
		item: () => undefined,
		itemImage: () => undefined
	}
};

describe('a gem looked up in the game data', () => {
	it('is the gem they know, or unknown', () => {
		expect([lookUpGem('Comet', LOADED), lookUpGem('Other', LOADED)]).toEqual([COMET, 'unknown']);
	});

	it('is not looked up while they load or when they failed to', () => {
		expect([
			lookUpGem('Comet', { kind: 'loading' }),
			lookUpGem('Comet', { kind: 'failed' })
		]).toEqual(['not-looked-up', 'not-looked-up']);
	});

	it('is known only when they know it', () => {
		expect([knownGem(COMET), knownGem('unknown'), knownGem('not-looked-up')]).toEqual([
			COMET,
			undefined,
			undefined
		]);
	});
});
