import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { KeptBuild, type MarkupPiece, readBuildFile, readTree } from '#lib/core.ts';
import {
	type Ascendancies,
	type DrawnItems,
	GAME_LANGUAGE,
	GAME_VERSION,
	gemIconFolder,
	type Gems,
	itemImageFolder,
	PASSIVE_SHEET_FILES,
	PASSIVE_SHEETS_FOLDER,
	type PassiveSheets,
	type PassiveTexts,
	type Uniques
} from './format.ts';
import { drawnItemOf, type GameData, loadGameData, unknownUnique } from './game-data.ts';
import { fileOfTheVersion } from './game-data.test-helper.ts';

const gems = fileOfTheVersion(
	import.meta.glob<Gems>('./*/*/gems.json', { import: 'default', eager: true }),
	`${GAME_LANGUAGE}/gems.json`
);
const ascendancies = fileOfTheVersion(
	import.meta.glob<Ascendancies>('./*/*/ascendancies.json', { import: 'default', eager: true }),
	`${GAME_LANGUAGE}/ascendancies.json`
);
const passives = fileOfTheVersion(
	import.meta.glob<PassiveTexts>('./*/*/passives.json', { import: 'default', eager: true }),
	`${GAME_LANGUAGE}/passives.json`
);
const bases = fileOfTheVersion(
	import.meta.glob<DrawnItems>('./*/*/bases.json', { import: 'default', eager: true }),
	`${GAME_LANGUAGE}/bases.json`
);
const uniques = fileOfTheVersion(
	import.meta.glob<Uniques>('./*/*/uniques.json', { import: 'default', eager: true }),
	`${GAME_LANGUAGE}/uniques.json`
);
const passiveSheets = fileOfTheVersion(
	import.meta.glob<PassiveSheets>('./*/passive-sheets/sheets.json', {
		import: 'default',
		eager: true
	}),
	`${PASSIVE_SHEETS_FOLDER}/${PASSIVE_SHEET_FILES.index}`
);

/** The entry of a key in a table of the game data, which the test reads there. */
function entryOf<Entry>(table: Readonly<Record<string, Entry>>, key: string): Entry {
	const entry = table[key];
	if (entry === undefined) {
		throw new Error(`no ${key} in the game data of ${GAME_VERSION}`);
	}
	return entry;
}

const widowhail = entryOf(uniques, 'Widowhail');
const warmongerBow = entryOf(bases, 'Warmonger Bow');

/** The folder of some art of the version under `static/`, as the script writes it. */
function staticFolder(folderOfTheVersion: string): string {
	return path.resolve(import.meta.dirname, '../../../static', folderOfTheVersion);
}

describe('loadGameData', () => {
	it('loads the game data of the version and language of the page', async () => {
		const data = await loadGameData();
		expect(data.version).toBe(GAME_VERSION);
		expect(data.gem('Metadata/Items/Gems/SkillGemSpark')).toEqual(
			entryOf(gems, 'Metadata/Items/Gems/SkillGemSpark')
		);
		expect(data.ascendancy('Witch3b')).toEqual(entryOf(ascendancies, 'Witch3b'));
		expect(data.passiveText('strength89')).toEqual(entryOf(passives, 'strength89'));
	});

	it('finds an id written exactly as in the game data only', async () => {
		const data = await loadGameData();
		expect([
			// The gems of the game live in two folders: Spark in `Gems/`, never in `Gem/`.
			data.gem('Metadata/Items/Gem/SkillGemSpark'),
			data.gem('metadata/items/gems/skillgemspark'),
			data.gem('SkillGemSpark'),
			// The properties every object inherits, which a file of a stranger may write as an id.
			data.gem('constructor'),
			data.gem('__proto__'),
			data.ascendancy('toString'),
			data.ascendancy('witch3b'),
			data.ascendancy('Ranger2'),
			data.passiveText('Strength89'),
			data.passiveText('hasOwnProperty')
		]).toEqual([
			undefined,
			undefined,
			undefined,
			undefined,
			undefined,
			undefined,
			undefined,
			undefined,
			undefined,
			undefined
		]);
	});

	it('gives the address of the portrait of a known ascendancy, at each side', async () => {
		const data = await loadGameData();
		expect(data.portrait('Witch3b', 88)).toMatch(/witch3b-88.*\.webp$/);
		expect(data.portrait('Witch3b', 520)).toMatch(/witch3b-520.*\.webp$/);
		expect([data.portrait('witch3b', 88), data.portrait('Ranger2', 88)]).toEqual([
			undefined,
			undefined
		]);
	});

	it('gives the address of the icon of a gem in the static files, none for a gem without one', async () => {
		const data = await loadGameData();
		expect(data.gemIcon('Metadata/Items/Gems/SkillGemSpark')).toBe(
			`/${gemIconFolder(GAME_VERSION)}/4k-sorceressspark.webp`
		);
		expect([data.gemIcon('Metadata/Items/Gem/SkillGemSpark'), data.gemIcon('constructor')]).toEqual(
			[undefined, undefined]
		);
	});

	it('finds the file of each icon the gems name in the static files, and no other', () => {
		const folder = staticFolder(gemIconFolder(GAME_VERSION));
		const icons = new Set(
			Object.values(gems).flatMap((gem) => (gem.icon === undefined ? [] : [gem.icon]))
		);
		expect(icons.size).toBeGreaterThan(800);
		expect(readdirSync(folder).sort()).toEqual([...icons].sort());
	});

	it('finds the item a hint names, its unique among the uniques with its tooltip and the name of its text among the bases', async () => {
		const data = await loadGameData();
		expect([
			data.item({ kind: 'unique', name: 'Widowhail' }),
			data.item({ kind: 'named', name: 'Warmonger Bow' })
		]).toEqual([
			{ foundIn: 'uniques', unique: widowhail },
			{ foundIn: 'bases', base: warmongerBow }
		]);
	});

	it('finds no item for a free text, a name of the other table, an unnamed hint, nor a name written otherwise', async () => {
		const data = await loadGameData();
		expect([
			data.item({ kind: 'named', name: 'Any Belt' }),
			// Widowhail is a unique: a hint without `unique_name` naming it is a free text.
			data.item({ kind: 'named', name: 'Widowhail' }),
			data.item({ kind: 'unique', name: 'Warmonger Bow' }),
			data.item({ kind: 'unnamed' }),
			data.item({ kind: 'unique', name: 'widowhail' }),
			data.item({ kind: 'named', name: 'constructor' }),
			data.itemImage({ kind: 'named', name: 'Any Belt' })
		]).toEqual([undefined, undefined, undefined, undefined, undefined, undefined, undefined]);
	});

	it('knows no unique of the name of a base', async () => {
		expect(unknownUnique({ kind: 'unique', name: 'Warmonger Bow' }, await loadGameData())).toEqual({
			kind: 'unique',
			name: 'Warmonger Bow'
		});
	});

	it('draws a unique and a base alike, by what they have in common', async () => {
		const data = await loadGameData();
		const found = [
			data.item({ kind: 'unique', name: 'Widowhail' }),
			data.item({ kind: 'named', name: 'Warmonger Bow' })
		];
		expect(found.map((item) => item && drawnItemOf(item))).toEqual([widowhail, warmongerBow]);
	});

	it('gives the charms by name, its bases and its uniques, and no other item', async () => {
		const data = await loadGameData();
		// Each found as the page finds the item a hint names: a text among the bases, a unique
		// among the uniques.
		const charmClasses = [
			...data.charms.bases.map((name) => data.item({ kind: 'named', name })),
			...data.charms.uniques.map((name) => data.item({ kind: 'unique', name }))
		].map((found) => found && drawnItemOf(found).itemClass);
		expect(data.charms.bases).toContain('Thawing Charm');
		expect(data.charms.uniques).toContain("Valako's Roar");
		expect(new Set(charmClasses)).toEqual(new Set(['Charm']));
		// Counted on 2026-12-02 in the game data of 0.5.5 (docs/game-data.md, The items).
		expect([data.charms.bases.length, data.charms.uniques.length]).toEqual([13, 12]);
	});

	it('gives the address of the image of an item in the static files', async () => {
		const data = await loadGameData();
		expect([
			data.itemImage({ kind: 'unique', name: 'Widowhail' }),
			data.itemImage({ kind: 'named', name: 'Warmonger Bow' })
		]).toEqual([
			`/${itemImageFolder(GAME_VERSION)}/${widowhail.image}`,
			`/${itemImageFolder(GAME_VERSION)}/${warmongerBow.image}`
		]);
	});

	it('finds the file of each image the items name in the static files, and no other', () => {
		const folder = staticFolder(itemImageFolder(GAME_VERSION));
		const images = new Set(
			[...Object.values(bases), ...Object.values(uniques)].flatMap((item) =>
				item.image === undefined ? [] : [item.image]
			)
		);
		expect(images.size).toBeGreaterThan(900);
		expect(readdirSync(folder).sort()).toEqual([...images].sort());
	});

	it('gives what the passive tree of the version draws, read by the core, each link between two of its passives', async () => {
		const { drawn } = (await loadGameData()).passiveTree;
		// Counted by the core (crates/passive-tree/src/game_version.rs): 3,917 and 4,552 at 0.5.5.
		expect(drawn.passives.length).toBeGreaterThan(3000);
		expect(drawn.links.length).toBeGreaterThan(drawn.passives.length);
		const placesOfNoPassive = drawn.links
			.flatMap((link) => [link.from, link.to])
			.filter((place) => drawn.passives[place] === undefined);
		expect(placesOfNoPassive).toEqual([]);
		// Its curved links as the arc of a canvas, one way or the other.
		const arcs = drawn.links.flatMap((link) => (link.arc === undefined ? [] : [link.arc]));
		expect(arcs.length).toBeGreaterThan(1000);
		expect(new Set(arcs.map((arc) => arc.turnsAnticlockwise))).toEqual(new Set([true, false]));
	});

	it('keeps the passive tree in the core, along which a kept build reads what it draws, its passives at a level and the card of one', async () => {
		const { kept, drawn } = (await loadGameData()).passiveTree;
		const sample = readBuildFile(
			readFileSync(new URL('../../../static/sample.build', import.meta.url))
		);
		if (!(sample instanceof KeptBuild)) {
			throw new Error(`not a build: ${JSON.stringify(sample)}`);
		}
		const drawnForTheSample = sample.drawnTree(kept);
		const atLevel100 = sample.treeAt(kept, 100);
		const placeOfCold = drawnForTheSample.passives.findIndex(
			(passive) => passive.textsId === 'cold_penetration8'
		);
		const coldCards = [37, 38].map((level) => sample.passiveOnItsCard(kept, placeOfCold, level));
		sample.free();
		// The sample is a Deadeye: its nineteen passives at the centre of the tree, beside those of
		// every build (crates/passive-tree/src/game_version.rs: 3,936 for `Ranger1` at 0.5.5).
		const passivesOfItsAscendancy = drawnForTheSample.passives.filter(
			(passive) => passive.offer === 'itsAscendancy'
		);
		expect(passivesOfItsAscendancy.map((passive) => passive.textsId)).toContain(
			'AscendancyRanger1Start'
		);
		expect(drawnForTheSample.passives.length).toBe(
			drawn.passives.length + passivesOfItsAscendancy.length
		);
		expect(passivesOfItsAscendancy).toHaveLength(19);
		// Every passive of the sample is taken at 100, each by its place among those drawn, its start
		// among them; and every point of its Deadeye spent (crates/passive-tree/src/sample_build.rs).
		expect(atLevel100.passives.every((passive) => passive.state !== 'takenLater')).toBe(true);
		const textsIdsAt100 = atLevel100.passives.map(
			(passive) => drawnForTheSample.passives[passive.drawnPlace]?.textsId
		);
		expect(textsIdsAt100).not.toContain(undefined);
		expect(textsIdsAt100).toContain('AscendancyRanger1Start');
		expect(atLevel100.pointsSpent).toEqual({
			shared: 87,
			firstSet: 2,
			secondSet: 2,
			ascendancy: 8,
			ascendancyPoints: 8
		});
		// The card of a passive, read on hover: taken at 38, with the note of the sample.
		expect(coldCards.map((card) => card.kind)).toEqual(['takenLater', 'takenSince']);
		expect(coldCards.map((card) => (card.kind === 'notTaken' ? undefined : card.level))).toEqual([
			38, 38
		]);
		const coldNote = coldCards[1]?.kind === 'takenSince' ? coldCards[1].authorNotes : undefined;
		const wordsOf = (piece: MarkupPiece) => (piece.kind === 'text' ? [piece.text] : []);
		expect(coldNote?.notes.flatMap((note) => note.pieces.flatMap(wordsOf))).toEqual([
			'The cold of Ice Shot goes through their resistances from here.'
		]);
		// Without a build, none of an ascendancy; the tree still gives it after a build has read it.
		expect(drawn.passives.every((passive) => passive.offer === 'everyBuild')).toBe(true);
		expect(kept.drawnWithoutABuild()).toEqual(drawn);
	});

	it('gives the index of the sheets of the passives, and the address of the image of each sheet', async () => {
		const { sheets, sheetAddresses } = (await loadGameData()).passiveTree;
		expect(sheets).toEqual(passiveSheets);
		const addressOf = (file: string): unknown =>
			expect.stringMatching(
				new RegExp(`/${GAME_VERSION}/${PASSIVE_SHEETS_FOLDER}/${file}$`.replaceAll('.', '\\.'))
			);
		expect(sheetAddresses).toEqual({
			icons: addressOf(PASSIVE_SHEET_FILES.icons),
			greyedIcons: addressOf(PASSIVE_SHEET_FILES.greyedIcons),
			frames: addressOf(PASSIVE_SHEET_FILES.frames)
		});
	});

	it('says which file is missing for a version it does not have', async () => {
		const console = vi.spyOn(globalThis.console, 'error').mockImplementation(() => {});
		await expect(loadGameData('0.1.0')).rejects.toThrow('game data: no en/gems.json for 0.1.0');
		expect(console).toHaveBeenCalledOnce();
	});
});

describe('readTree', () => {
	it('throws for a text the core can’t read as a passive tree, with the words of the core', () => {
		expect(() => readTree('{"passives":{},"links":[]}')).toThrow(
			'not a passive tree: missing field `classes` at line 1 column 26'
		);
		expect(readTree('{"passives":{},"links":[],"classes":{}}').drawnWithoutABuild()).toEqual({
			passives: [],
			links: []
		});
	});
});

describe('unknownUnique', () => {
	/** Game data that know the unique Widowhail and the base Warmonger Bow, and nothing else. */
	const gameData: Pick<GameData, 'item'> = {
		item: (hinted) => {
			if (hinted.kind === 'unique' && hinted.name === 'Widowhail') {
				return { foundIn: 'uniques', unique: widowhail };
			}
			if (hinted.kind === 'named' && hinted.name === 'Warmonger Bow') {
				return { foundIn: 'bases', base: warmongerBow };
			}
			return undefined;
		}
	};

	it('is the unique a hint names that the game data don’t know, never a free text nor a known item', () => {
		expect([
			unknownUnique({ kind: 'unique', name: 'Ashen Covenant' }, gameData),
			unknownUnique({ kind: 'unique', name: 'Widowhail' }, gameData),
			// A free text the game data don't know either.
			unknownUnique({ kind: 'named', name: 'Any Belt' }, gameData),
			unknownUnique({ kind: 'named', name: 'Warmonger Bow' }, gameData),
			unknownUnique({ kind: 'unnamed' }, gameData)
		]).toEqual([
			{ kind: 'unique', name: 'Ashen Covenant' },
			undefined,
			undefined,
			undefined,
			undefined
		]);
	});
});
