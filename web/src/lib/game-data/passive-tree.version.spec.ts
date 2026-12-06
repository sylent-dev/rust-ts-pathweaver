// The passive tree of the version of the page, as its files are committed (`tree.json`, the
// texts of its passives, the index of its sheets): what holds between them, and the measures
// `docs/game-data.md` quotes of them, with their numbers at 0.5.5. The test to run again, and to
// look at, at each new version of the game data (the `update-game-data` skill): a number that
// changes there is a change of the game to read, recorded again once read.

import { describe, expect, it } from 'vitest';
import type { PassiveKind, PassiveOffer } from '#lib/core.ts';
import { frameNameOf, type TakenOrNot } from '#lib/tree/tree-art.ts';
import {
	type Ascendancies,
	GAME_LANGUAGE,
	GAME_VERSION,
	type PassiveSheets,
	type PassiveTexts,
	type PassiveTree,
	type Replacements,
	type TreeLink,
	type TreePassive,
	type TreePosition
} from './format.ts';

/** The file of the version of the page among those a glob found, by its path in the version. */
function fileOfTheVersion<File>(files: Record<string, File>, pathInTheVersion: string): File {
	const file = files[`./${GAME_VERSION}/${pathInTheVersion}`];
	if (file === undefined) {
		throw new Error(`no ${pathInTheVersion} in the game data of ${GAME_VERSION}`);
	}
	return file;
}

const tree = fileOfTheVersion(
	import.meta.glob<PassiveTree>('./*/tree.json', { import: 'default', eager: true }),
	'tree.json'
);
const texts = fileOfTheVersion(
	import.meta.glob<PassiveTexts>('./*/*/passives.json', { import: 'default', eager: true }),
	`${GAME_LANGUAGE}/passives.json`
);
const sheets = fileOfTheVersion(
	import.meta.glob<PassiveSheets>('./*/passive-sheets/sheets.json', {
		import: 'default',
		eager: true
	}),
	'passive-sheets/sheets.json'
);
const ascendancies = fileOfTheVersion(
	import.meta.glob<Ascendancies>('./*/*/ascendancies.json', { import: 'default', eager: true }),
	`${GAME_LANGUAGE}/ascendancies.json`
);

const passives = Object.values(tree.passives);
const treeCentre: TreePosition = { x: 0, y: 0 };

/** The passive of an id, which the tree has: the tests of the ids come first. */
function passiveOf(id: string): TreePassive {
	const passive = tree.passives[id];
	if (passive === undefined) {
		throw new Error(`no passive ${id} in the tree`);
	}
	return passive;
}

/** How far a position is from another, in units of the tree. */
function distanceBetween(position: TreePosition, otherPosition: TreePosition): number {
	return Math.hypot(position.x - otherPosition.x, position.y - otherPosition.y);
}

/** How many of some values there are of each key. */
function countByKey<Value>(
	values: readonly Value[],
	keyOf: (value: Value) => string
): Record<string, number> {
	const counts: Record<string, number> = {};
	for (const value of values) {
		const key = keyOf(value);
		counts[key] = (counts[key] ?? 0) + 1;
	}
	return counts;
}

/** The ids of some list that the tree has no passive of. */
function idsOfNoPassive(ids: readonly string[]): string[] {
	return ids.filter((id) => tree.passives[id] === undefined);
}

/** The ends of a link, its passives. */
function endsOf(link: TreeLink): [TreePassive, TreePassive] {
	return [passiveOf(link.from), passiveOf(link.to)];
}

/** The replacements of every class and of every ascendancy, by the name or the id of who has them. */
const replacementsByOwner = new Map<string, Replacements>(
	Object.entries(tree.classes)
		.flatMap(([name, treeClass]) => [
			{ owner: name, replacements: treeClass.replacements },
			...Object.entries(treeClass.ascendancies).map(([id, ascendancy]) => ({
				owner: id,
				replacements: ascendancy.replacements
			}))
		])
		.flatMap(({ owner, replacements }) =>
			replacements === undefined ? [] : [[owner, replacements] as const]
		)
);

describe(`the passives of ${GAME_VERSION}`, () => {
	it('counts the passives of each kind', () => {
		expect(countByKey(passives, (passive) => passive.kind)).toEqual({
			small: 2980,
			attribute: 293,
			notable: 1191,
			keystone: 33,
			jewelSocket: 19,
			classStart: 6,
			ascendancyStart: 22
		});
		expect(passives).toHaveLength(4544);
	});

	it('gives the passives of an ascendancy to the ascendancies of the classes, but one', () => {
		const ofAnAscendancy = passives.flatMap((passive) => passive.ascendancy ?? []);
		const idsWithPassives = new Set(ofAnAscendancy);
		expect(ofAnAscendancy).toHaveLength(429);
		const idsOfTheClasses = Object.values(tree.classes).flatMap((treeClass) =>
			Object.keys(treeClass.ascendancies)
		);
		expect(idsOfTheClasses.toSorted()).toEqual(Object.keys(ascendancies).toSorted());
		expect(idsOfTheClasses.filter((id) => !idsWithPassives.has(id))).toEqual(['Witch3b']);
		expect([...idsWithPassives].filter((id) => !idsOfTheClasses.includes(id))).toEqual([]);
	});

	it('gives an ascendancy passives of its own, or those of another of its class that has some', () => {
		const idsWithPassives = new Set(passives.flatMap((passive) => passive.ascendancy ?? []));
		for (const treeClass of Object.values(tree.classes)) {
			for (const [id, ascendancy] of Object.entries(treeClass.ascendancies)) {
				if (idsWithPassives.has(id)) {
					expect(ascendancy.passivesOf, id).toBeUndefined();
					continue;
				}
				const passivesOf = ascendancy.passivesOf ?? '';
				expect(Object.keys(treeClass.ascendancies), id).toContain(passivesOf);
				expect(idsWithPassives.has(passivesOf), id).toBe(true);
				const replacedAscendancies = Object.keys(ascendancy.replacements ?? {}).map(
					(replacedId) => passiveOf(replacedId).ascendancy
				);
				expect(new Set(replacedAscendancies), id).toEqual(new Set([passivesOf]));
			}
		}
	});

	it('keeps every ascendancy 100 units inside the ring of the starts of the classes', () => {
		const ringRadius = Math.min(
			...passives
				.filter((passive) => passive.kind === 'classStart')
				.map((classStart) => distanceBetween(classStart, treeCentre))
		);
		const reach = Math.max(
			...passives
				.filter((passive) => passive.ascendancy !== undefined)
				.map((passive) => distanceBetween(passive, treeCentre))
		);
		expect(ringRadius).toBeCloseTo(1442.83, 2);
		expect(reach).toBeCloseTo(1266.89, 2);
	});

	it('starts each class from the start of a class', () => {
		expect(Object.keys(tree.classes)).toEqual([
			'Druid',
			'Huntress',
			'Mercenary',
			'Monk',
			'Ranger',
			'Sorceress',
			'Warrior',
			'Witch'
		]);
		const startKinds = Object.values(tree.classes).map(
			(treeClass) => tree.passives[treeClass.start]?.kind
		);
		expect(new Set(startKinds)).toEqual(new Set(['classStart']));
	});

	it('names the passives of a condition among those of the tree, most for the Oracle', () => {
		const conditions = passives.flatMap((passive) => passive.unlockedBy ?? []);
		expect(countByKey(conditions, (condition) => condition.ascendancy ?? 'any build')).toEqual({
			Druid1: 176,
			'any build': 3
		});
		expect(idsOfNoPassive(conditions.flatMap((condition) => condition.passives))).toEqual([]);
		expect(conditions.filter((condition) => condition.passives.length === 0)).toEqual([]);
	});

	it("marks the twelve notables of the Smith of Kitava whose one link the game doesn't draw", () => {
		const idsThatHideTheirLinks = Object.entries(tree.passives).flatMap(([id, passive]) =>
			passive.hidesItsLinks === true ? [id] : []
		);
		expect(idsThatHideTheirLinks).toHaveLength(12);
		for (const id of idsThatHideTheirLinks) {
			expect(passiveOf(id), id).toMatchObject({ kind: 'notable', ascendancy: 'Warrior3' });
			const others = tree.links.flatMap((link) =>
				link.from === id ? [link.to] : link.to === id ? [link.from] : []
			);
			expect(others, id).toEqual(['AscendancyWarrior3Notable6_0']);
		}
	});
});

describe(`the links of ${GAME_VERSION}`, () => {
	it('links two passives of the tree, a pair once', () => {
		expect(tree.links).toHaveLength(5185);
		expect(idsOfNoPassive(tree.links.flatMap((link) => [link.from, link.to]))).toEqual([]);
		const pairs = new Set(tree.links.map((link) => [link.from, link.to].toSorted().join(' ')));
		expect(pairs.size).toBe(5185);
		expect(tree.links.filter((link) => link.from === link.to)).toEqual([]);
	});

	it('curves a link around a centre as far from both its ends, within 0.11 unit', () => {
		const gaps = tree.links.flatMap((link) => {
			if (link.curveCentre === undefined) {
				return [];
			}
			const [from, to] = endsOf(link);
			return Math.abs(
				distanceBetween(from, link.curveCentre) - distanceBetween(to, link.curveCentre)
			);
		});
		expect(gaps).toHaveLength(1730);
		expect(Math.max(...gaps)).toBeLessThan(0.11);
		expect(Math.max(...gaps)).toBeGreaterThan(0.1);
	});

	it('turns three links along half a circle, the way Path of Building tells, every other curved link far from it', () => {
		const halfTurns = tree.links.flatMap((link) =>
			link.halfTurn === undefined ? [] : [`${link.from} to ${link.to}, ${link.halfTurn}`]
		);
		expect(halfTurns).toEqual([
			'area_attacks49 to area_attacks59, anticlockwise',
			'chaos12 to chaos37, clockwise',
			'criticals23 to criticals37, clockwise'
		]);
		// How far the turn of a curved link is from half a circle, in radians.
		const gapToHalfACircle = (link: TreeLink, curveCentre: TreePosition): number => {
			const angleOf = (end: TreePassive): number =>
				Math.atan2(end.y - curveCentre.y, end.x - curveCentre.x);
			const [from, to] = endsOf(link);
			const fullTurn = 2 * Math.PI;
			const turn = (((angleOf(to) - angleOf(from)) % fullTurn) + fullTurn) % fullTurn;
			return Math.abs(turn - Math.PI);
		};
		const gaps = { ofHalfTurns: [] as number[], ofOtherCurvedLinks: [] as number[] };
		for (const link of tree.links) {
			if (link.curveCentre !== undefined) {
				const gap = gapToHalfACircle(link, link.curveCentre);
				(link.halfTurn === undefined ? gaps.ofOtherCurvedLinks : gaps.ofHalfTurns).push(gap);
			}
		}
		expect(Math.max(...gaps.ofHalfTurns)).toBeLessThan(0.004);
		expect(Math.min(...gaps.ofOtherCurvedLinks)).toBeGreaterThan(0.26);
	});

	it('links an ascendancy to the rest of the tree by the start of its class, the Pathfinder by four more', () => {
		const linksOutOfAnAscendancy = tree.links.filter((link) => {
			const [from, to] = endsOf(link);
			return from.ascendancy !== to.ascendancy;
		});
		expect(linksOutOfAnAscendancy.filter((link) => link.curveCentre !== undefined)).toEqual([]);
		expect(
			countByKey(linksOutOfAnAscendancy, (link) => {
				const [from, to] = endsOf(link);
				return `${from.kind} of ${from.ascendancy ?? 'the tree'} to ${to.kind} of ${to.ascendancy ?? 'the tree'}`;
			})
		).toMatchObject({ 'small of Ranger3 to small of the tree': 4 });
		expect(
			linksOutOfAnAscendancy.filter((link) => {
				const [from, to] = endsOf(link);
				return from.kind === 'classStart' && to.kind === 'ascendancyStart';
			})
		).toHaveLength(22);
		expect(linksOutOfAnAscendancy).toHaveLength(26);
	});
});

describe(`the replacements of ${GAME_VERSION}`, () => {
	it('counts the passives each class and ascendancy has in place of others', () => {
		expect(
			Object.fromEntries(
				[...replacementsByOwner].map(([owner, replacements]) => [
					owner,
					Object.keys(replacements).length
				])
			)
		).toEqual({ Druid: 18, Huntress: 18, Witch: 23, Witch3b: 13 });
	});

	it('replaces a passive of the tree by a passive that is none of the tree, each of an id of its own', () => {
		const replacements = [...replacementsByOwner.values()];
		expect(
			idsOfNoPassive(replacements.flatMap((byReplacedId) => Object.keys(byReplacedId)))
		).toEqual([]);
		const replacementIds = replacements.flatMap((byReplacedId) =>
			Object.values(byReplacedId).map((replacement) => replacement.id)
		);
		expect(idsOfNoPassive(replacementIds)).toEqual(replacementIds);
		expect(new Set(replacementIds).size).toBe(72);
		expect(replacementIds).toHaveLength(72);
	});

	it('replaces a small passive or a notable by one or the other, four times of the other kind', () => {
		const kindPairs = [...replacementsByOwner.values()].flatMap((byReplacedId) =>
			Object.entries(byReplacedId).map(
				([replacedId, replacement]) => `${passiveOf(replacedId).kind} by ${replacement.kind}`
			)
		);
		expect(countByKey(kindPairs, (kindPair) => kindPair)).toEqual({
			'small by small': 52,
			'notable by notable': 16,
			'notable by small': 3,
			'small by notable': 1
		});
	});
});

describe(`the icons and the texts of the passives of ${GAME_VERSION}`, () => {
	it('gives each passive but a jewel socket and a start its icon in the sheets', () => {
		const kindsWithoutAnIcon = new Set(
			passives.filter((passive) => passive.iconIndex === undefined).map((passive) => passive.kind)
		);
		expect(kindsWithoutAnIcon).toEqual(new Set(['jewelSocket', 'classStart', 'ascendancyStart']));
		const iconIndexes = [
			...passives.flatMap((passive) => passive.iconIndex ?? []),
			...[...replacementsByOwner.values()].flatMap((byReplacedId) =>
				Object.values(byReplacedId).map((replacement) => replacement.iconIndex)
			)
		];
		expect(iconIndexes).toHaveLength(4497 + 72);
		expect(iconIndexes.filter((iconIndex) => sheets.icons[iconIndex] === undefined)).toEqual([]);
		expect(sheets.icons).toHaveLength(677);
		expect(Object.keys(sheets.frames)).toHaveLength(39);
		expect(sheets.scale).toBe(0.5);
	});

	it('holds every frame the tree draws a passive in, of every kind, offer and look', () => {
		const offers: PassiveOffer[] = ['everyBuild', 'itsAscendancy', 'oneAscendancyAlone'];
		const kinds: PassiveKind[] = [
			'small',
			'attribute',
			'notable',
			'keystone',
			'jewelSocket',
			'classStart',
			'ascendancyStart'
		];
		const takenOrNot: TakenOrNot[] = ['notTaken', 'taken'];
		const frameNames = new Set(
			offers.flatMap((offer) =>
				kinds.flatMap((kind) =>
					takenOrNot.flatMap((taken) => frameNameOf({ kind, offer }, taken) ?? [])
				)
			)
		);

		expect([...frameNames].filter((name) => sheets.frames[name] === undefined)).toEqual([]);
		expect(frameNames.size).toBe(17);
	});

	it('names each passive and each passive in place of another, and no other', () => {
		const replacementIds = [...replacementsByOwner.values()].flatMap((byReplacedId) =>
			Object.values(byReplacedId).map((replacement) => replacement.id)
		);
		expect(Object.keys(texts).toSorted()).toEqual(
			[...Object.keys(tree.passives), ...replacementIds].toSorted()
		);
		expect(Object.keys(texts)).toHaveLength(4616);
	});

	it('leaves without a stat the starts, most jewel sockets and the notables that are a choice', () => {
		const idsWithoutAStat = Object.entries(texts).flatMap(([id, text]) =>
			text.stats.length === 0 ? [id] : []
		);
		expect(countByKey(idsWithoutAStat, (id) => passiveOf(id).kind)).toEqual({
			classStart: 6,
			ascendancyStart: 22,
			jewelSocket: 17,
			notable: 5
		});
	});
});
