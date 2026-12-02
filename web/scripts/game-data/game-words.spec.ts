import { describe, expect, it } from 'vitest';
import { gameWords } from './game-words.ts';

describe('gameWords', () => {
	it('keeps the words of the links of the game, without their references', () => {
		expect(gameWords('Deals [Lightning] damage in an [AoESkill|area]')).toBe(
			'Deals Lightning damage in an area'
		);
	});

	it('writes the line breaks of the game as one character, without the spaces around the text', () => {
		expect(gameWords(' First line.\r\nSecond line.\r\n')).toBe('First line.\nSecond line.');
	});
});
