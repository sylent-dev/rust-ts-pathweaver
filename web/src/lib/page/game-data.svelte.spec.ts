import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TREE_WITHOUT_A_PASSIVE } from '#lib/game-data/game-data.test-helper.ts';
import type { GameData } from '#lib/game-data/game-data.ts';
import { charmsOfTheGame, PageGameData } from './game-data.svelte.ts';

const loadGameData = vi.hoisted(() => vi.fn<() => Promise<GameData>>());
vi.mock('#lib/game-data/game-data.ts', () => ({ loadGameData }));

const DATA: GameData = {
	version: '0.5.5',
	charms: { bases: [], uniques: [] },
	passiveTree: TREE_WITHOUT_A_PASSIVE,
	gem: () => undefined,
	ascendancy: () => undefined,
	portrait: () => undefined,
	gemIcon: () => undefined,
	item: () => undefined,
	itemImage: () => undefined
};

describe('the game data of the page', () => {
	beforeEach(() => {
		loadGameData.mockReset();
	});

	it('load once, however many parts of the page ask for them', async () => {
		loadGameData.mockResolvedValue(DATA);
		const gameData = new PageGameData();
		const first = gameData.load();
		const second = gameData.load();
		expect(gameData.state).toEqual({ kind: 'loading' });
		expect([await first, await second, await gameData.load()]).toEqual([DATA, DATA, DATA]);
		expect(gameData.state).toEqual({ kind: 'loaded', gameData: DATA });
		expect(loadGameData).toHaveBeenCalledOnce();
	});

	it('load again after a failure, which they pass on and say', async () => {
		loadGameData.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(DATA);
		const gameData = new PageGameData();
		await expect(gameData.load()).rejects.toThrow('offline');
		expect(gameData.state).toEqual({ kind: 'failed' });
		const again = gameData.load();
		expect(gameData.state).toEqual({ kind: 'loading' });
		expect(await again).toBe(DATA);
		expect(gameData.state).toEqual({ kind: 'loaded', gameData: DATA });
		expect(loadGameData).toHaveBeenCalledTimes(2);
	});

	it('know their charms once loaded, none before or after a failure', () => {
		const charms = { bases: ['Thawing Charm'], uniques: ['Nascent Hope'] };
		expect([
			charmsOfTheGame({ kind: 'loaded', gameData: { ...DATA, charms } }),
			charmsOfTheGame({ kind: 'loading' }),
			charmsOfTheGame({ kind: 'failed' })
		]).toEqual([charms, { bases: [], uniques: [] }, { bases: [], uniques: [] }]);
	});

	it('start loading for a part of the page that reads their state, a failure left in it', async () => {
		loadGameData.mockRejectedValueOnce(new Error('offline'));
		const gameData = new PageGameData();
		gameData.startLoad();
		expect(gameData.state).toEqual({ kind: 'loading' });
		await vi.waitFor(() => {
			expect(gameData.state).toEqual({ kind: 'failed' });
		});
	});
});
