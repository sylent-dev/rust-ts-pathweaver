// The sentences of the stats of the tree that `bad-stats.ts` finds bad for the player, in the texts
// of the version of the page, as they are committed: at 1.0.1, 94 of the 1,412 with a number, each
// sorted by hand on 2026-12-24. The test to run again, and to look at, at each new version of the
// game data (the `update-poe2-data` skill): read the sentences that come and go, and those of the
// new version that aren't listed though they are bad; a sentence misread is a case for the rule,
// with its test in `bad-stats.spec.ts`, never a line of this list.

import { expect, it } from 'vitest';
import { passiveTexts } from '#lib/game-data/committed-tables.test-helper.ts';
import { gameWords } from '#lib/game-data/game-words.ts';
import { isBadForThePlayer, sentencesOf } from './bad-stats.ts';
import { templateOf } from './passive-stats.ts';

/** The sentences with a number of every passive of the game, each once, without its line break. */
function sentencesOfTheGame(): string[] {
	const sentences = Object.values(passiveTexts).flatMap(({ stats }) =>
		stats.flatMap((stat) => sentencesOf(templateOf(gameWords(stat))))
	);
	return [...new Set(sentences.map((sentence) => sentence.trim()))].filter((sentence) =>
		sentence.includes('#')
	);
}

const BAD_SENTENCES = [
	"# seconds after being Damaged by an Enemy Hit, take Damage equal to #% of that Hit's Damage",
	'#% faster start of inherent Rage loss',
	'#% increased Grenade Detonation Time',
	'#% increased Life Cost of Skills',
	'#% increased Mana Cost of Skills',
	'#% increased Movement Speed Penalty from using Skills while moving',
	'#% increased penalty to Accuracy Rating at range',
	'#% less Armour and Evasion Rating',
	'#% less Attributes',
	'#% less Evasion Rating',
	'#% less Knockback Distance for Blocked Hits',
	'#% less Life Recovery from Flasks',
	'#% less Magnitude of Chill you inflict',
	'#% less Magnitude of Shock you inflict',
	'#% less Mana Recovery Rate',
	'#% less Poison Duration',
	'#% less Reservation Efficiency of non-Companion Skills',
	'#% less Spirit',
	'#% less bonuses gained from Equipped Wand',
	'#% less effect of Archon Buffs on you',
	'#% less maximum Life',
	'#% less maximum Mana',
	'#% more Mana Cost of Skills if you have no Energy Shield',
	'#% of Damage taken bypasses Energy Shield',
	'#% reduced Accuracy Rating',
	'#% reduced Accuracy Rating while Surrounded',
	'#% reduced Accuracy Rating while moving',
	'#% reduced Area of Effect',
	'#% reduced Armour',
	'#% reduced Armour, Evasion and Energy Shield',
	'#% reduced Attack Speed',
	'#% reduced Attack Speed with Crossbows',
	'#% reduced Cast Speed when on Full Life',
	'#% reduced Critical Hit Chance',
	'#% reduced Curse Duration',
	'#% reduced Damage',
	'#% reduced Energy Shield Recharge Rate',
	'#% reduced Evasion Rating if you have been Hit Recently',
	"#% reduced Evasion Rating if you haven't been Hit Recently",
	'#% reduced Freeze Duration on Enemies',
	'#% reduced Grenade Damage',
	'#% reduced Ice Crystal Life',
	'#% reduced Life Regeneration rate',
	'#% reduced Magnitude of Poison you inflict',
	'#% reduced Mana Regeneration Rate while stationary',
	'#% reduced Movement Speed',
	'#% reduced Poison Duration',
	'#% reduced Presence Area of Effect',
	'#% reduced Projectile Speed',
	'#% reduced Projectile Speed for Spell Skills',
	'#% reduced Reservation Efficiency of Minion Skills',
	'#% reduced Sand Disk Travel Distance',
	'#% reduced Skill Effect Duration',
	'#% reduced Skill Speed',
	'#% reduced Spell Area Damage',
	'#% reduced Spell Damage',
	'#% reduced Spirit',
	'#% reduced Spirit Reservation Efficiency of Skills',
	'#% reduced bonuses gained from Equipped Focus',
	'#% reduced maximum Energy Shield',
	'#% reduced maximum Life',
	'#% reduced maximum Mana',
	'#% slower start of Energy Shield Recharge',
	'-#% to Chaos Resistance',
	'-#% to all Elemental Resistances',
	'-#% to all Elemental Resistances per non-Idol Augment in your Equipment',
	'-#% to amount of Damage Prevented by Deflection',
	'Archon recovery period expires #% slower',
	'Create # Tempests with #% less Durability',
	'Detonator skills have #% reduced damage',
	"Enemies regain #% of Concentration every second if they haven't lost Concentration in the past # seconds",
	'Fragment Skills have #% increased Detonation Time',
	'Grenade Skills require consuming # Mana Flask charges',
	'Hits against you have #% more Critical Damage Bonus',
	'Leech Life #% less quickly',
	'Leech Life #% slower',
	'Lose # Defiler when you take Physical Damage from a Hit',
	'Lose #% of maximum Life and Energy Shield when you use a Chaos Skill',
	'Lose #% of maximum Mana per Second',
	'Minions have #% reduced Attack Speed',
	'Minions have #% reduced Cast Speed',
	'Minions have #% reduced Life Recovery rate',
	'Non-Minion Skills have #% less Reservation Efficiency',
	'Offering Skills have #% reduced Duration',
	'Offerings have #% reduced Maximum Life',
	'Reserves #% of Life',
	'Sacrifice #% of maximum Energy Shield when you Cast a Spell',
	'Sand Disks have #% reduced Area of Effect',
	'Skills have +# to Rage cost',
	'Spell Skills have #% reduced Area of Effect',
	"Take #% more Damage over Time if you haven't started taking Damage over Time in the past second",
	'Totems reserve # Spirit each',
	'You take #% of damage from Blocked Hits',
	'• have #% less duration'
];

it('finds bad for the player 94 of the 1,412 sentences with a number, these', () => {
	const sentences = sentencesOfTheGame();
	expect(sentences.length).toBe(1412);
	expect(sentences.filter(isBadForThePlayer).sort()).toEqual(BAD_SENTENCES);
});
