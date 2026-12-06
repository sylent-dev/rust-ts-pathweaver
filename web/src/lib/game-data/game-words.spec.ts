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

	it('keeps the words of the markup of the game, without its tags, one inside another too', () => {
		expect(
			[
				'Grants Skill: <underline>{Mirage Deadeye}',
				'<bold>{A <underline>{nested} tag}',
				'A brace left {open}'
			].map(gameWords)
		).toEqual(['Grants Skill: Mirage Deadeye', 'A nested tag', 'A brace left {open}']);
	});
});
