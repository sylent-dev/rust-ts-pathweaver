// The rule of the search in the tree: which passives drawn the words typed find (`specs.md`,
// Passive tree), on passives made for the tests, then on the tree of the game data of the page.

import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { type DrawnPassive, KeptBuild, readBuildFile } from '#lib/core.ts';
import type { PassiveText } from '#lib/game-data/format.ts';
import { type GameData, loadGameData } from '#lib/game-data/game-data.ts';
import { foundCounts, passivesFound } from './passive-search.ts';
import { type TakenAtLevel, takenAtLevelOf } from './taken-at-level.ts';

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
	named: { name: 'Honed Instincts', stats: ['8% increased Accuracy Rating'] },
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
	{ kind: 'notable', textsId: 'named' },
	{ kind: 'classStart', textsId: 'classStart' },
	{ kind: 'ascendancyStart', textsId: 'ascendancyStart' },
	{ kind: 'small', textsId: 'unknown' }
];

/**
 * The ids of the texts of the passives of the tests that a text typed finds, `undefined` for a
 * text that searches nothing.
 */
function found(typed: string): string[] | undefined {
	const places = passivesFound(passives, (id) => texts[id], typed);
	return places === undefined
		? undefined
		: [...places].map((place) => passives[place]?.textsId ?? `no passive at ${place}`);
}

describe('the words of a text typed in the field', () => {
	it('are its letters and its digits whatever the case, its other signs between words', () => {
		expect(found('  +10% Incr-CRIT  ')).toEqual(['critical']);
	});

	it('search nothing in a text without a letter nor a digit, apart from a search that finds nothing', () => {
		expect(found(' +% ')).toBeUndefined();
		expect(found('')).toBeUndefined();
		expect(found('zzz')).toEqual([]);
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

	it('finds a passive by its name alone, as by one of its stats', () => {
		expect(found('honed inst')).toEqual(['named']);
		expect(found('accuracy')).toEqual(['named']);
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

describe('the count of the passives found', () => {
	/** Taken at the level at place 0, later at place 2, the others not taken. */
	const takenAtLevel: TakenAtLevel = [
		{ drawnPlace: 0, state: 'taken', weaponSets: 'bothSets', heldSince: 1 },
		undefined,
		{ drawnPlace: 2, state: 'takenLater', weaponSets: 'firstSetAlone', heldSince: undefined },
		undefined
	];

	it('counts in the build the passives found it takes, now or later, in the tree every one', () => {
		expect(foundCounts(new Set([0, 1, 2, 3]), takenAtLevel)).toEqual({
			inTheBuild: 2,
			inTheTree: 4
		});
	});

	it('counts none in the build when it takes none of them, and none at all for nothing found', () => {
		expect(foundCounts(new Set([1, 3]), takenAtLevel)).toEqual({ inTheBuild: 0, inTheTree: 2 });
		expect(foundCounts(new Set(), takenAtLevel)).toEqual({ inTheBuild: 0, inTheTree: 0 });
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
	const countFound = (typed: string) => passivesFound(drawn, gameData.passiveText, typed)?.size;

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
		const { drawn: drawnForTheSample } = readTheSample(1);
		const found = passivesFound(
			drawnForTheSample.passives,
			gameData.passiveText,
			'thrilling chase'
		);
		expect(countFound('thrilling chase')).toBe(0);
		expect([...(found ?? [])].map((place) => drawnForTheSample.passives[place]?.textsId)).toEqual([
			'AscendancyRanger1Notable6'
		]);
	});

	it('counts in the build the passives found it takes at the level and those it takes later alike', () => {
		const countsAt = (level: number) => {
			const { drawn: drawnForTheSample, atLevel } = readTheSample(level);
			const found = passivesFound(drawnForTheSample.passives, gameData.passiveText, 'projectile');
			return foundCounts(found ?? new Set(), takenAtLevelOf(drawnForTheSample, atLevel));
		};
		const [atLevel1, atLevel100] = [countsAt(1), countsAt(100)];
		expect(atLevel1.inTheBuild).toBeGreaterThan(0);
		expect(atLevel1.inTheBuild).toBeLessThan(atLevel1.inTheTree);
		expect(atLevel100).toEqual(atLevel1);
	});

	/** What the tree draws for the sample build of the website and its passives at a level. */
	function readTheSample(level: number) {
		const sample = readBuildFile(
			readFileSync(new URL('../../../static/sample.build', import.meta.url))
		);
		if (!(sample instanceof KeptBuild)) {
			throw new Error(`not a build: ${JSON.stringify(sample)}`);
		}
		try {
			const { kept } = gameData.passiveTree;
			return { drawn: sample.drawnTree(kept), atLevel: sample.treeAt(kept, level) };
		} finally {
			sample.free();
		}
	}
});
