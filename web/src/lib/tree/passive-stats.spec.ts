// The rule that adds up the stats of the passives (`specs.md`, Passive tree), each of its cases
// on stats as the game data write them.

import { describe, expect, it } from 'vitest';
import { addedUp } from './passive-stats.ts';

/** The texts of the lines of these passives added up, each passive its stats. */
function linesOf(...passives: readonly (readonly string[])[]): string[] {
	return addedUp(passives).map((line) => line.text);
}

describe('the lines added up', () => {
	it('adds two lines whose texts are the same once each number is #', () => {
		expect(linesOf(['12% increased Fire Damage'], ['20% increased Fire Damage'])).toEqual([
			'32% increased Fire Damage'
		]);
	});

	it('adds numbers with a decimal point as the game writes them', () => {
		expect(
			linesOf(
				['Gain 0.25 Charges per second'],
				['Gain 0.33 Charges per second'],
				['Regenerate 0.1% of maximum Life per second'],
				['Regenerate 0.2% of maximum Life per second']
			)
		).toEqual(['Gain 0.58 Charges per second', 'Regenerate 0.3% of maximum Life per second']);
	});

	it('compares the texts as they are shown, a keyword in brackets as its words', () => {
		expect(linesOf(['+5 to all [Attributes]'], ['+7 to all [Attributes|Attributes]'])).toEqual([
			'+12 to all Attributes'
		]);
	});

	it('keeps apart the lines of other words, in the order they are first met', () => {
		expect(
			linesOf(
				['10% increased Cold Damage', '8% increased Fire Damage'],
				['10% increased Fire Damage']
			)
		).toEqual(['10% increased Cold Damage', '18% increased Fire Damage']);
	});

	it('sums the attribute passives in one line', () => {
		const attributePassives = Array.from({ length: 73 }, () => [
			'+5 to any [Attributes|Attribute]'
		]);
		expect(linesOf(...attributePassives)).toEqual(['+365 to any Attribute']);
	});
});

describe('a line of several numbers', () => {
	it('adds its first number when the others, a condition, are the same', () => {
		expect(
			linesOf(
				['25% chance for [Projectile|Projectiles] to Pierce Enemies within 3m distance of you'],
				['50% chance for [Projectile|Projectiles] to Pierce Enemies within 3m distance of you']
			)
		).toEqual(['75% chance for Projectiles to Pierce Enemies within 3m distance of you']);
	});

	it('keeps two lines whose other numbers differ', () => {
		expect(
			linesOf(['10% chance to Blind Enemies within 3m'], ['10% chance to Blind Enemies within 6m'])
		).toEqual(['10% chance to Blind Enemies within 3m', '10% chance to Blind Enemies within 6m']);
	});

	it('adds both numbers of a range', () => {
		expect(
			linesOf(
				['Adds 1 to 7 [Lightning] damage to Attacks'],
				['Adds 1 to 7 [Lightning] damage to Attacks']
			)
		).toEqual(['Adds 2 to 14 Lightning damage to Attacks']);
	});
});

describe('a stat written both ways', () => {
	it('is one line, the larger side less the smaller, in the words of the larger', () => {
		expect(
			linesOf(
				['12% increased Grenade Damage'],
				['12% increased Grenade Damage'],
				['80% reduced Grenade Damage']
			)
		).toEqual(['56% reduced Grenade Damage']);
		expect(linesOf(['20% reduced Grenade Damage'], ['30% increased Grenade Damage'])).toEqual([
			'10% increased Grenade Damage'
		]);
	});

	it('reads « faster » and « slower » so', () => {
		expect(
			linesOf(
				['10% faster start of Energy Shield Recharge'],
				['4% slower start of Energy Shield Recharge']
			)
		).toEqual(['6% faster start of Energy Shield Recharge']);
	});

	it('reads « + » and « - » so', () => {
		expect(
			linesOf(['+8% to [Resistances|Fire Resistance]'], ['-20% to [Resistances|Fire Resistance]'])
		).toEqual(['-12% to Fire Resistance']);
		expect(
			linesOf(['-4% to [Resistances|Fire Resistance]'], ['+10% to [Resistances|Fire Resistance]'])
		).toEqual(['+6% to Fire Resistance']);
	});

	it('shows no line when its sides cancel out', () => {
		expect(linesOf(['10% increased Armour'], ['10% reduced Armour'])).toEqual([]);
	});

	it('reads a word alone, never inside another', () => {
		expect(linesOf(['Gain 5% of Damage as Extra Damage while Unincreased'])).toEqual([
			'Gain 5% of Damage as Extra Damage while Unincreased'
		]);
	});
});

describe('a line shown as it is written', () => {
	it('never adds « more » nor « less », which multiply', () => {
		expect(
			linesOf(
				['10% more Damage with Hits'],
				['10% more Damage with Hits'],
				['20% less Damage taken']
			)
		).toEqual(['10% more Damage with Hits', '10% more Damage with Hits', '20% less Damage taken']);
	});

	it('shows a line without a number once', () => {
		expect(
			linesOf(['[Ignite|Ignites] you inflict spread'], ['[Ignite|Ignites] you inflict spread'])
		).toEqual(['Ignites you inflict spread']);
	});

	it('keeps the breaks of a line of two', () => {
		expect(
			linesOf(['Create 3 Tempests with 40% less Durability\nTempests no longer copy Projectiles'])
		).toEqual(['Create 3 Tempests with 40% less Durability\nTempests no longer copy Projectiles']);
	});

	it('adds nothing for a passive without a stat', () => {
		expect(linesOf([], ['5% increased Attack Speed'], [])).toEqual(['5% increased Attack Speed']);
	});
});

describe('the pieces and the key of a line', () => {
	it('gives its numbers apart from its words', () => {
		expect(
			addedUp([['Adds 1 to 7 [Lightning] damage'], ['Adds 1 to 7 [Lightning] damage']])
		).toEqual([
			{
				key: 'Adds # to # Lightning damage',
				text: 'Adds 2 to 14 Lightning damage',
				pieces: [
					{ kind: 'words', text: 'Adds ' },
					{ kind: 'number', text: '2' },
					{ kind: 'words', text: ' to ' },
					{ kind: 'number', text: '14' },
					{ kind: 'words', text: ' Lightning damage' }
				]
			}
		]);
	});

	it('keeps the key of a line whatever its numbers and its side', () => {
		const [increased] = addedUp([['10% increased Armour']]);
		const [reduced] = addedUp([['10% reduced Armour'], ['5% reduced Armour']]);
		expect(reduced?.text).toBe('15% reduced Armour');
		expect(reduced?.key).toBe(increased?.key);
	});

	it('tells apart the same line shown twice as it is written', () => {
		const keys = addedUp([['10% more Damage'], ['10% more Damage']]).map((line) => line.key);
		expect(new Set(keys).size).toBe(2);
	});
});
