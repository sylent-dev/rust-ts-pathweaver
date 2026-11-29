import { describe, expect, it } from 'vitest';
import type { Gem } from './format.ts';
import { gemName, idEnd } from './names-of-ids.ts';

const BONESHATTER_ID = 'Metadata/Items/Gems/SkillGemBoneshatter';

describe('idEnd', () => {
	// The same rule as `id_start` in the core, these cases tested there too
	// (`crates/build-file/src/ignored/tests.rs`).
	it('gives what follows the last « / » of an id, or the whole id when nothing does', () => {
		expect([idEnd(BONESHATTER_ID), idEnd('dexterity46'), idEnd('Metadata/'), idEnd('')]).toEqual([
			'SkillGemBoneshatter',
			'dexterity46',
			'Metadata/',
			''
		]);
	});
});

describe('the name of a gem', () => {
	const boneshatter: Gem = { name: 'Boneshatter', kind: 'skill', attributes: [], tags: [] };
	const gameData = { gem: (id: string) => (id === BONESHATTER_ID ? boneshatter : undefined) };

	it('is the name of the game when the game data know it', () => {
		expect(gemName(BONESHATTER_ID, gameData)).toBe('Boneshatter');
	});

	it("is the end of its id when they don't know it, or aren't there", () => {
		expect([
			gemName('Metadata/Items/Gems/SupportGemBrink', gameData),
			gemName(BONESHATTER_ID, undefined)
		]).toEqual(['SupportGemBrink', 'SkillGemBoneshatter']);
	});
});
