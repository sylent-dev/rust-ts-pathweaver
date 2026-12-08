import { describe, expect, it } from 'vitest';
import { folderOfTheBrowser, piecesOfFolder } from './game-folders.ts';

describe('a folder in pieces', () => {
	it('ends each piece after a slash of Windows or of Linux, keeping every character', () => {
		expect(piecesOfFolder(String.raw`%USERPROFILE%\My Games/Path of Exile 2\BuildPlanner`)).toEqual(
			['%USERPROFILE%\\', 'My Games/', 'Path of Exile 2\\', 'BuildPlanner']
		);
	});

	it('keeps a folder without a slash whole', () => {
		expect(piecesOfFolder('BuildPlanner')).toEqual(['BuildPlanner']);
	});
});

describe('the folder of the system of the browser', () => {
	it('is that of Linux on Linux and a Steam Deck, of Windows on any other', () => {
		const userAgents = [
			'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Safari/537.36',
			'Mozilla/5.0 (X11; Linux x86_64; Valve Steam GameOverlay/1764) AppleWebKit/537.36 Chrome/126.0 Safari/537.36',
			'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:146.0) Gecko/20100101 Firefox/146.0',
			'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15',
			'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36'
		];
		expect(userAgents.map((userAgent) => folderOfTheBrowser(userAgent).system)).toEqual([
			'game-folder-linux',
			'game-folder-linux',
			'game-folder-windows',
			'game-folder-windows',
			'game-folder-windows'
		]);
	});
});
