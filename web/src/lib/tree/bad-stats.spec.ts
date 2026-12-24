// The rule that finds the lines of the stats bad for the player (`specs.md`, Passive tree), each of
// its cases on templates, the texts of the game with `#` in place of their numbers.

import { describe, expect, it } from 'vitest';
import { isBadForThePlayer, sentencesOf } from './bad-stats.ts';

/** The sentences of these the rule finds bad. */
const badSentencesAmong = (...sentences: readonly string[]) => sentences.filter(isBadForThePlayer);

describe('a line bad for the player', () => {
	it('is a stat that goes down, never one that goes up', () => {
		const down = [
			'#% reduced maximum Mana',
			'#% less maximum Life',
			'#% slower start of Energy Shield Recharge',
			'-#% to Chaos Resistance',
			'Gain # fewer Lightning Surge from Triggering Elemental Surge',
			'Minions have #% reduced Attack Speed'
		];
		const up = [
			'#% increased maximum Mana',
			'#% more Maximum Life',
			'#% faster start of Energy Shield Recharge',
			'+#% to Chaos Resistance'
		];
		expect(badSentencesAmong(...down, ...up)).toEqual(down);
	});

	it('is a cost, a penalty, a wait or a loss that goes up, never one that goes down', () => {
		const up = [
			'#% increased Mana Cost of Skills',
			'Skills have +# to Rage cost',
			'#% increased Movement Speed Penalty from using Skills while moving',
			'#% increased Damage taken while on Low Life',
			'Take #% more Damage over Time',
			'#% increased Grenade Detonation Time',
			'#% increased Volatility Explosion delay',
			'#% faster start of inherent Rage loss',
			'+# Strength Requirement',
			'Take +# Physical Damage from Hits'
		];
		const down = [
			'• cost #% less',
			'Blue: Skills have #% less cost',
			'#% reduced Movement Speed Penalty while Blocking',
			'#% less Elemental Damage taken',
			'Take -# Physical Damage from Hits while you have Defiler',
			'#% reduced Trap Detonation Time',
			'-# second to base Energy Shield Recharge delay',
			'Inherent loss of Rage is #% slower',
			'Skills lose Combo #% slower',
			'#% reduced Flask Charges used',
			'Martial Weapons have #% reduced Attribute Requirements',
			'Invoked Spells consume #% less Energy',
			'Persistent Buffs have #% less Reservation',
			'Skills reserve #% less Spirit',
			'-# Strength Requirement'
		];
		expect(badSentencesAmong(...up, ...down)).toEqual(up);
	});

	it('is a buff that ends sooner or comes back later, not a debuff on the player', () => {
		const bad = ['Archon recovery period expires #% slower', 'Buffs on you expire #% faster'];
		expect(
			badSentencesAmong(
				...bad,
				'Archon recovery period expires #% faster',
				'Buffs on you expire #% slower',
				'Debuffs on you expire #% faster',
				'#% reduced Slowing Potency of Debuffs on You',
				'#% reduced effect of Curses on you',
				'#% reduced Poison Duration on you',
				'#% reduced duration of Ignites inflicted on you while you have a Totem'
			)
		).toEqual(bad);
	});

	it('turns over what the enemies have, and back what they take', () => {
		const bad = [
			'Hits against you have #% more Critical Damage Bonus',
			'Enemies you Curse have +#% to Chaos Resistance'
		];
		expect(
			badSentencesAmong(
				...bad,
				'Hits against you have #% reduced Critical Damage Bonus',
				'Hits have #% reduced Critical Hit Chance against you',
				'Enemies you Mark have #% reduced Accuracy Rating',
				'Enemies Frozen by you have -#% to Cold Resistance',
				'Enemies Pinned by you deal #% reduced Damage',
				'Enemies you Electrocute have #% increased Damage taken',
				'Enemies Frozen by you take #% increased Cold Damage',
				'Each Totem applies #% increased Damage taken to Enemies in their Presence'
			)
		).toEqual(bad);
	});

	it('takes from the player, without going up nor down', () => {
		const bad = [
			'Reserves #% of Life',
			'Lose #% of maximum Mana per Second',
			'Sacrifice #% of maximum Energy Shield when you Cast a Spell',
			'You take #% of damage from Blocked Hits',
			'#% of Damage taken bypasses Energy Shield'
		];
		expect(
			badSentencesAmong(
				...bad,
				'Maximum Life is #',
				'#% of Damage taken Recouped as Life',
				'#% of Skill Mana Costs Converted to Life Costs'
			)
		).toEqual(bad);
	});

	it('is not one that only names a cost, a reservation or the enemies', () => {
		expect(
			badSentencesAmong(
				'#% increased Mana Cost Efficiency',
				'#% increased Spell Damage with Spells that cost Life',
				'#% increased Reservation Efficiency of Herald Skills',
				'Fragment Skills have #% increased Area of Effect per second of Detonation Time',
				'#% increased Damage per Curse on you',
				'#% increased Damage with Hits against Enemies affected by Ailments',
				'Targets can be affected by +# of your Poisons at the same time'
			)
		).toEqual([]);
	});
});

describe('the sentences of a line', () => {
	it('are one a line of the text, the line breaks kept', () => {
		const text = 'Storm and Plant Spells:\n• deal #% more damage\n• have #% less duration';
		expect(sentencesOf(text)).toEqual([
			'Storm and Plant Spells:',
			'\n• deal #% more damage',
			'\n• have #% less duration'
		]);
	});

	it('go on where the next line starts in lower case', () => {
		const broken = "#% increased Mana Cost Efficiency of Attacks if you've\nused a Mana Flask";
		expect(sentencesOf(broken)).toEqual([broken]);
		// The words on both sides of the break are read together.
		const enemies = 'Enemies you Mark\nhave -#% to Chaos Resistance';
		expect(badSentencesAmong(...sentencesOf(enemies))).toEqual([]);
	});
});
