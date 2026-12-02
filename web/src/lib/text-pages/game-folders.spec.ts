import { describe, expect, it } from 'vitest';
import { piecesOfFolder } from './game-folders.ts';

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
