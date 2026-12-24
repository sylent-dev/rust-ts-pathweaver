// The rule that adds up the stats of the passives (`specs.md`, Passive tree), each of its cases
// on stats as the game data write them.

import { beforeAll, describe, expect, it } from 'vitest';
import type { PassiveAtLevel } from '#lib/core.ts';
import type { PassiveText } from '#lib/game-data/format.ts';
import { type GameData, loadGameData } from '#lib/game-data/game-data.ts';
import { readTheSample } from '#lib/game-data/sample-build.test-helper.ts';
import { passiveTaken, passiveTakenLater } from '#lib/page/opened-build.test-helper.ts';
import type { WeaponSet } from '#lib/page/weapon-set.svelte.ts';
import { addedUp, changedFirst, type StatLine, statsAtLevel } from './passive-stats.ts';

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

	it('rounds a sum to the most decimals of the numbers it adds, its zeros at the end dropped', () => {
		expect(
			linesOf(
				['Gain 0.125 Charges per second'],
				['Gain 0.25 Charges per second'],
				['Regenerate 0.125% of maximum Life per second'],
				['0.25% of Damage Leeched as Life'],
				['0.25% of Damage Leeched as Life']
			)
		).toEqual([
			'Gain 0.375 Charges per second',
			'Regenerate 0.125% of maximum Life per second',
			'0.5% of Damage Leeched as Life'
		]);
	});

	it('rounds a sum to the most decimals, whichever line writes them first', () => {
		expect(linesOf(['Gain 0.25 Charges per second'], ['Gain 0.125 Charges per second'])).toEqual([
			'Gain 0.375 Charges per second'
		]);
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

	it('shows no line when its sides cancel out once shown, their decimals added', () => {
		expect(
			linesOf(['+0.1 metres to Range'], ['+0.2 metres to Range'], ['-0.3 metres to Range'])
		).toEqual([]);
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

	it('keeps the numbers it doesn’t add as they are written', () => {
		expect(
			linesOf(
				['12.125% more Damage with Hits'],
				['25% chance for Projectiles to Pierce Enemies within 0.125m distance of you']
			)
		).toEqual([
			'12.125% more Damage with Hits',
			'25% chance for Projectiles to Pierce Enemies within 0.125m distance of you'
		]);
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
					{ kind: 'number', text: '2', isBad: false },
					{ kind: 'words', text: ' to ' },
					{ kind: 'number', text: '14', isBad: false },
					{ kind: 'words', text: ' Lightning damage' }
				]
			}
		]);
	});

	it('marks the numbers of a sentence bad for the player alone, in its place', () => {
		const [line] = addedUp([['50% more amount of Life Leeched\nLeech Life 67% less quickly']]);
		expect(line?.pieces).toEqual([
			{ kind: 'number', text: '50', isBad: false },
			{ kind: 'words', text: '% more amount of Life Leeched' },
			{ kind: 'words', text: '\nLeech Life ' },
			{ kind: 'number', text: '67', isBad: true },
			{ kind: 'words', text: '% less quickly' }
		]);
	});

	it('reads a line written two ways on the side its sum is shown on', () => {
		const isBad = (...stats: readonly string[]) =>
			addedUp(stats.map((stat) => [stat])).map(({ text, pieces }) => [
				text,
				pieces.some((piece) => piece.kind === 'number' && piece.isBad)
			]);
		expect(isBad('10% increased Armour', '15% reduced Armour')).toEqual([
			['5% reduced Armour', true]
		]);
		expect(isBad('20% increased Armour', '15% reduced Armour')).toEqual([
			['5% increased Armour', false]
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

describe('the stats of the passives a build has taken at a level', () => {
	/** Passives of the tests, drawn in this order, each with its texts by its id. */
	const texts: Readonly<Record<string, PassiveText>> = {
		fire: { name: 'Fire', stats: ['10% increased Fire Damage'] },
		cold: { name: 'Cold', stats: ['10% increased Cold Damage'] },
		moreFire: { name: 'More Fire', stats: ['5% increased Fire Damage'] },
		start: { name: 'RANGER', stats: [] }
	};
	const drawn = ['fire', 'cold', 'moreFire', 'start', 'unknown'].map((textsId) => ({ textsId }));
	const passiveText = (textsId: string) => texts[textsId];
	const linesAt = (atLevel: readonly PassiveAtLevel[], weaponSet: WeaponSet = 1) =>
		statsAtLevel(atLevel, weaponSet, drawn, passiveText).lines.map((line) => line.text);

	it('orders the lines by the level of the passive that first gives them, then the tree', () => {
		expect(
			linesAt([
				passiveTaken({ drawnPlace: 0, heldSince: 20 }),
				passiveTaken({ drawnPlace: 1, heldSince: 5 }),
				passiveTaken({ drawnPlace: 2, heldSince: 20 })
			])
		).toEqual(['10% increased Cold Damage', '15% increased Fire Damage']);
		// Given in the other order: the order of the tree still decides between the two.
		expect(
			linesAt([
				passiveTaken({ drawnPlace: 1, heldSince: 5 }),
				passiveTaken({ drawnPlace: 0, heldSince: 5 })
			])
		).toEqual(['10% increased Fire Damage', '10% increased Cold Damage']);
	});

	it('adds the shared passives and those of the weapon set, never those taken later', () => {
		const atLevel = [
			passiveTaken({ drawnPlace: 0, heldSince: 2 }),
			passiveTaken({ drawnPlace: 1, heldSince: 3, weaponSets: 'secondSetAlone' }),
			passiveTaken({ drawnPlace: 2, heldSince: 4, weaponSets: 'firstSetAlone' }),
			passiveTakenLater({ drawnPlace: 1 })
		];
		expect(linesAt(atLevel, 1)).toEqual(['15% increased Fire Damage']);
		expect(linesAt(atLevel, 2)).toEqual(['10% increased Fire Damage', '10% increased Cold Damage']);
		expect(statsAtLevel(atLevel, 1, drawn, passiveText).passiveCount).toBe(2);
	});

	it('counts the passives taken without a stat, or whose texts the game data lack', () => {
		expect(
			statsAtLevel(
				[
					passiveTaken({ drawnPlace: 3, heldSince: 1 }),
					passiveTaken({ drawnPlace: 4, heldSince: 1 })
				],
				1,
				drawn,
				passiveText
			)
		).toEqual({
			passiveCount: 2,
			lines: []
		});
		expect(statsAtLevel([], 1, drawn, passiveText)).toEqual({ passiveCount: 0, lines: [] });
	});
});

describe('the lines changed since the level before', () => {
	/** The lines of these stats, one passive each. */
	const lines = (...stats: readonly string[]) => addedUp(stats.map((stat) => [stat]));
	/** The lines shown, each its text and whether it changed. */
	const shown = (now: readonly StatLine[], before?: readonly StatLine[]) =>
		changedFirst(now, before).map((line) => [line.text, line.isChanged]);

	it('puts the lines new or changed first, each part in its order', () => {
		const before = lines('5% increased Armour', '10% increased Fire Damage', '+5 to Strength');
		const now = lines(
			'5% increased Armour',
			'15% increased Fire Damage',
			'+5 to Strength',
			'Gain Tailwind on Skill use'
		);
		expect(shown(now, before)).toEqual([
			['15% increased Fire Damage', true],
			['Gain Tailwind on Skill use', true],
			['5% increased Armour', false],
			['+5 to Strength', false]
		]);
	});

	it('marks a line that turned to its other side', () => {
		expect(shown(lines('10% reduced Armour'), lines('10% increased Armour'))).toEqual([
			['10% reduced Armour', true]
		]);
	});

	it('marks none without a level before', () => {
		expect(shown(lines('5% increased Armour'))).toEqual([['5% increased Armour', false]]);
	});
});

describe('the stats of the sample build on the game data of the page', () => {
	let gameData: GameData;
	beforeAll(async () => {
		gameData = await loadGameData();
	});

	/** The stats of the sample build of the website at a level, in a weapon set. */
	function sampleStatsAt(level: number, weaponSet: WeaponSet = 1) {
		const { kept } = gameData.passiveTree;
		return readTheSample((sample) => {
			const drawn = sample.drawnTree(kept);
			const atLevel = sample.treeAt(kept, level).passives;
			return statsAtLevel(atLevel, weaponSet, drawn.passives, gameData.passiveText);
		});
	}
	const textsOf = (lines: readonly StatLine[]) => lines.map((line) => line.text);

	it('has no passive at 1, then one a level from 2, its lines in the order taken', () => {
		expect(gameData.version).toBe('1.0.1');
		expect(sampleStatsAt(1)).toEqual({ passiveCount: 0, lines: [] });
		expect(textsOf(sampleStatsAt(2).lines)).toEqual(['10% increased Projectile Damage']);
		expect(textsOf(sampleStatsAt(3).lines)).toEqual([
			'10% increased Projectile Damage',
			'+5 to any Attribute'
		]);
	});

	it('puts the line of the passive taken at a level first', () => {
		const [before, now] = [sampleStatsAt(2).lines, sampleStatsAt(3).lines];
		expect(changedFirst(now, before).map((line) => [line.text, line.isChanged])).toEqual([
			['+5 to any Attribute', true],
			['10% increased Projectile Damage', false]
		]);
	});

	it('adds up the passives of the weapon set chosen once the build has two', () => {
		const [firstSet, secondSet] = [sampleStatsAt(88, 1), sampleStatsAt(88, 2)];
		expect(firstSet.lines[0]?.text).toBe('57% increased Projectile Damage');
		expect(secondSet.lines[0]?.text).toBe('47% increased Projectile Damage');
		expect(firstSet.lines.find((line) => line.text.endsWith('to any Attribute'))?.text).toBe(
			'+155 to any Attribute'
		);
		expect(new Set(firstSet.lines.map((line) => line.key)).size).toBe(firstSet.lines.length);
	});
});
