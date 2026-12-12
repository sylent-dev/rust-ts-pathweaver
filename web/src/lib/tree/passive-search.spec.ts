// The rule of the search in the tree: which passives drawn the words typed find (`specs.md`,
// Passive tree), on passives made for the tests, then on the tree of the game data of the page.

import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { type DrawnPassive, KeptBuild, readBuildFile } from '#lib/core.ts';
import type { PassiveText } from '#lib/game-data/format.ts';
import { type GameData, loadGameData } from '#lib/game-data/game-data.ts';
import { passivesFound, searchedWords } from './passive-search.ts';

type SearchedPassive = Pick<DrawnPassive, 'kind' | 'textsId'>;

/** Passives of the tests, drawn in this order, each with its texts by its id. */
const texts: Readonly<Record<string, PassiveText>> = {
	critical: {
		name: 'Sharpened Edge',
		stats: ['10% increased [Critical|Critical Hit] Chance']
	},
	fire: { name: 'Fire Resistance', stats: ['+8% to [Resistances|Fire Resistance]'] },
	crossbow: { name: 'Crossbow Damage', stats: ['12% increased Damage with Crossbows'] },
	bow: { name: 'Bow Speed', stats: ['4% increased Attack Speed with Bows'] },
	againstYou: {
		name: 'Guarded',
		stats: ['Hits against you have 20% reduced [Critical|Critical] Damage Bonus']
	},
	marked: { name: 'Mirage', stats: ['Grants Skill: <underline>{Mirage Deadeye}'] },
	classStart: { name: 'RANGER', stats: [] },
	ascendancyStart: { name: 'Deadeye', stats: [] }
};
const passives: readonly SearchedPassive[] = [
	{ kind: 'notable', textsId: 'critical' },
	{ kind: 'small', textsId: 'fire' },
	{ kind: 'small', textsId: 'crossbow' },
	{ kind: 'small', textsId: 'bow' },
	{ kind: 'small', textsId: 'againstYou' },
	{ kind: 'notable', textsId: 'marked' },
	{ kind: 'classStart', textsId: 'classStart' },
	{ kind: 'ascendancyStart', textsId: 'ascendancyStart' },
	{ kind: 'small', textsId: 'unknown' }
];

/** The ids of the texts of the passives of the tests that a text typed finds. */
function found(typed: string): string[] {
	const places = passivesFound(passives, (id) => texts[id], typed);
	return [...places].map((place) => passives[place]?.textsId ?? `no passive at ${place}`);
}

describe('the words of a text typed in the field', () => {
	it('are its letters and its digits in lower case, its other signs between words', () => {
		expect(searchedWords('  Crit-HIT +10%  ')).toEqual(['crit', 'hit', '10']);
	});

	it('are none for a text without a letter nor a digit, which searches nothing', () => {
		expect(searchedWords(' +% ')).toEqual([]);
		expect(found(' +% ')).toEqual([]);
		expect(found('')).toEqual([]);
	});
});

describe('the passives a search finds', () => {
	it('reads a keyword of the game as it is shown', () => {
		expect(found('crit hit')).toEqual(['critical']);
		expect(found('Critical Hit Chance')).toEqual(['critical']);
	});

	it('finds the words typed as the starts of words of a line, in a row, whatever the case', () => {
		expect(found('FIRE RES')).toEqual(['fire']);
		expect(found('res fire')).toEqual([]);
		expect(found('hit chance')).toEqual(['critical']);
	});

	it('finds a word typed at the start of a word only', () => {
		expect(found('bow')).toEqual(['bow']);
		expect(found('crossbow')).toEqual(['crossbow']);
		expect(found('rossbow')).toEqual([]);
	});

	it("doesn't find the words typed apart on a line, nor across its name and a stat", () => {
		expect(found('crit chance')).toEqual([]);
		expect(found('edge critical')).toEqual([]);
	});

	it('reads a word of the game inside its markup', () => {
		expect(found('mirage dead')).toEqual(['marked']);
	});

	it('never finds a start, of a class or of an ascendancy, nor a passive whose texts the game data lack', () => {
		expect(found('ranger')).toEqual([]);
		expect(found('deadeye')).toEqual(['marked']);
		expect(found('unknown')).toEqual([]);
	});
});

describe('the search on the tree of the game data of the page', () => {
	let gameData: GameData;
	/** The passives drawn without a build: those of every build, outside the ascendancies. */
	let drawn: readonly SearchedPassive[];
	beforeAll(async () => {
		gameData = await loadGameData();
		drawn = gameData.passiveTree.drawn.passives;
	});

	/** How many passives drawn without a build a text typed finds. */
	const countFound = (typed: string) => passivesFound(drawn, gameData.passiveText, typed).size;

	// 9a measured 54, 41 and 10 on the 4,481 passives of the tree outside the ascendancies
	// (`specs.md`): those of the Oracle (176) and those without a link (23) besides, which the tree
	// draws for a build of the Oracle, or that takes one, alone.
	it('finds as many passives as measured on the tree of 1.0, among those drawn without a build', () => {
		expect(gameData.version).toBe('1.0.0');
		expect(drawn).toHaveLength(4282);
		expect(countFound('crit hit')).toBe(53);
		expect(countFound('ele res')).toBe(35);
		expect(countFound('es')).toBe(9);
	});

	it('finds the passives of the ascendancy of a build among those drawn for it', () => {
		const sample = readBuildFile(
			readFileSync(new URL('../../../static/sample.build', import.meta.url))
		);
		if (!(sample instanceof KeptBuild)) {
			throw new Error(`not a build: ${JSON.stringify(sample)}`);
		}
		const drawnForTheSample = sample.drawnTree(gameData.passiveTree.kept);
		sample.free();
		const foundForTheSample = passivesFound(
			drawnForTheSample.passives,
			gameData.passiveText,
			'thrilling chase'
		);
		expect(countFound('thrilling chase')).toBe(0);
		expect(
			[...foundForTheSample].map((place) => drawnForTheSample.passives[place]?.textsId)
		).toEqual(['AscendancyRanger1Notable6']);
	});
});
