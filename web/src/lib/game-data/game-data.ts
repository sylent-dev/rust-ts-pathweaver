// The game data as the page reads them (see docs/game-data.md): the files of a version and a
// language, loaded when a build first needs them, and the lookup of an id. Each call loads them
// again: the page keeps the ones it loaded (`page/game-data.svelte.ts`).
//
// Vite copies each file under a name made from its contents, which the browser keeps without
// asking again (`static/_headers`), and loads a file only when the page asks for it. The icons of
// the gems and the images of the items are static files instead (`gemIconFolder`,
// `itemImageFolder`), too many for their addresses in the code. The passive tree is read by the
// core, which the page gives the text of `tree.json` to (docs/technical-choices.md, Passive tree).

import { asset } from '$app/paths';
import type { AssetPath } from '$app/types';
import {
	type CharmsOfTheGame,
	type DrawnTree,
	type HintedItem,
	type KeptTree,
	loadCore,
	readTree
} from '#lib/core.ts';
import {
	type Ascendancies,
	type Ascendancy,
	GAME_LANGUAGE,
	GAME_VERSION,
	type Gem,
	gemIconFolder,
	type Gems,
	type DrawnItem,
	itemImageFolder,
	type DrawnItems,
	PASSIVE_SHEET_FILES,
	PASSIVE_SHEETS_FOLDER,
	type PassiveSheetName,
	type PassiveSheets,
	type PassiveText,
	type PassiveTexts,
	type Unique,
	type Uniques,
	portraitFile,
	type PortraitSide
} from './format.ts';

const gemFiles = import.meta.glob<Gems>('./*/*/gems.json', { import: 'default' });
const ascendancyFiles = import.meta.glob<Ascendancies>('./*/*/ascendancies.json', {
	import: 'default'
});
const baseFiles = import.meta.glob<DrawnItems>('./*/*/bases.json', { import: 'default' });
const uniqueFiles = import.meta.glob<Uniques>('./*/*/uniques.json', { import: 'default' });
const passiveTextFiles = import.meta.glob<PassiveTexts>('./*/*/passives.json', {
	import: 'default'
});
// The addresses of the portraits only, a few bytes each: an image loads when the page shows it.
const portraitFiles = import.meta.glob<string>('./*/portraits/*.webp', {
	query: '?url',
	import: 'default',
	eager: true
});
// The text of `tree.json`, as the core reads it, not the object Vite would make of it.
const treeFiles = import.meta.glob<string>('./*/tree.json', { query: '?raw', import: 'default' });
const passiveSheetIndexFiles = import.meta.glob<PassiveSheets>('./*/passive-sheets/sheets.json', {
	import: 'default'
});
// The addresses of the sheets only, as those of the portraits.
const passiveSheetImageFiles = import.meta.glob<string>('./*/passive-sheets/*.webp', {
	query: '?url',
	import: 'default',
	eager: true
});

/**
 * The item a hint names, by the table it was found in: a unique, with its tooltip, or a base.
 */
export type ItemOfTheGame =
	{ foundIn: 'uniques'; unique: Unique } | { foundIn: 'bases'; base: DrawnItem };

/**
 * What the inventory draws of an item, whichever table it was found in: its item class, its cells
 * and its image (a unique is one too, with its tooltip besides).
 */
export function drawnItemOf(item: ItemOfTheGame): DrawnItem {
	return item.foundIn === 'uniques' ? item.unique : item.base;
}

/** The passive tree of a version of the game, as the page draws it. */
export interface TreeOfTheGame {
	/**
	 * The tree kept in the core, read once from `tree.json` and never let go: a build kept beside
	 * it is given it to read its passives along (see crates/wasm/src/kept_tree.rs).
	 */
	readonly kept: KeptTree;
	/**
	 * What the tree draws when it reads no build, its passives and its links, as the core gives
	 * them (see crates/wasm/src/drawn_tree.rs).
	 */
	readonly drawn: DrawnTree;
	/** Where the icons and the frames of the passives are in their sheets. */
	readonly sheets: PassiveSheets;
	/** The address of the image of each sheet: an image loads when the tree draws from it. */
	readonly sheetAddresses: Readonly<Record<PassiveSheetName, string>>;
}

/** The class of the items RePoE names charms, which Maxroll writes in `Trinket1`. */
const CHARM_ITEM_CLASS = 'Charm';

/** The game data of one version of the game, in one language. */
export interface GameData {
	/** The version of the game they are for, such as `0.5.5`. */
	readonly version: string;
	/**
	 * The charms of the game data by name, which the core places a charm of `Trinket1` with
	 * (`specs.md`, Inventory), since it doesn't read the game data.
	 */
	readonly charms: CharmsOfTheGame;
	readonly passiveTree: TreeOfTheGame;
	/** The gem of an id, such as `Metadata/Items/Gem/SkillGemSpark`, or `undefined` if unknown. */
	gem(id: string): Gem | undefined;
	/** The ascendancy of an id, such as `Witch3b`, or `undefined` if unknown. */
	ascendancy(id: string): Ascendancy | undefined;
	/**
	 * The name and the stats of a passive by the id of its texts (`textsId` of a passive drawn),
	 * such as `strength89`, or `undefined` if unknown.
	 */
	passiveText(textsId: string): PassiveText | undefined;
	/** The address of the portrait of an ascendancy, or `undefined` if it has none. */
	portrait(ascendancyId: string, side: PortraitSide): string | undefined;
	/** The address of the icon of a gem, or `undefined` if it has none or is unknown. */
	gemIcon(gemId: string): string | undefined;
	/**
	 * The item a hint names: its unique among the uniques, the name of its text among the bases;
	 * `undefined` for a name the game data don't know (a free text of its author: « Any Belt »).
	 */
	item(hinted: HintedItem): ItemOfTheGame | undefined;
	/** The address of the image of the item a hint names, or `undefined` if it has none or is unknown. */
	itemImage(hinted: HintedItem): string | undefined;
}

/** A hint of a unique, which names it by its name. */
export type UniqueHint = Extract<HintedItem, { kind: 'unique' }>;

/**
 * The unique a hint names when the game data don't know it, a warning (`specs.md`, Unknown and
 * invalid entries); none for an item they know, or a name of its author they can't look up, which
 * is a free text (« Any Belt »).
 */
export function unknownUnique(
	hinted: HintedItem,
	gameData: Pick<GameData, 'item'>
): UniqueHint | undefined {
	return hinted.kind === 'unique' && gameData.item(hinted) === undefined ? hinted : undefined;
}

/**
 * A table of the game data by id, or by name for the items. A `Map`, so that an id is compared
 * exactly with the ids of the game (`specs.md`, Unknown and invalid entries): an id of a
 * stranger's file such as `constructor` finds nothing, where the properties of an object would
 * give the ones every object inherits.
 */
function byExactKey<T>(table: Readonly<Record<string, T>>): ReadonlyMap<string, T> {
	return new Map(Object.entries(table));
}

/** The names of the items of a table that are charms. */
function charmNames(items: ReadonlyMap<string, DrawnItem>): string[] {
	return [...items].filter(([, item]) => item.itemClass === CHARM_ITEM_CLASS).map(([name]) => name);
}

/** Loads a file of the game data, or says which is missing. */
async function load<T>(
	files: Record<string, () => Promise<T>>,
	version: string,
	name: string
): Promise<T> {
	const file = files[`./${version}/${name}`];
	if (file === undefined) {
		throw new Error(`game data: no ${name} for ${version}`);
	}
	return file();
}

/** The address of the image of each sheet of the passives of a version, or says which is missing. */
function passiveSheetAddresses(version: string): Record<PassiveSheetName, string> {
	const addressOf = (sheet: PassiveSheetName): string => {
		const name = `${PASSIVE_SHEETS_FOLDER}/${PASSIVE_SHEET_FILES[sheet]}`;
		const address = passiveSheetImageFiles[`./${version}/${name}`];
		if (address === undefined) {
			throw new Error(`game data: no ${name} for ${version}`);
		}
		return address;
	};
	return {
		icons: addressOf('icons'),
		greyedIcons: addressOf('greyedIcons'),
		frames: addressOf('frames')
	};
}

/**
 * Loads the passive tree of a version: the core, which reads the text of `tree.json`, keeps its
 * tree and gives what it draws, and the index of the sheets. A `tree.json` the core can't read
 * throws, with the words of the core.
 */
async function loadTree(version: string): Promise<TreeOfTheGame> {
	const [treeJson, sheets] = await Promise.all([
		load(treeFiles, version, 'tree.json'),
		load(passiveSheetIndexFiles, version, `${PASSIVE_SHEETS_FOLDER}/${PASSIVE_SHEET_FILES.index}`),
		loadCore()
	]);
	const kept = readTree(treeJson);
	return {
		kept,
		drawn: kept.drawnWithoutABuild(),
		sheets,
		sheetAddresses: passiveSheetAddresses(version)
	};
}

/**
 * Loads the game data of a version and a language, the passive tree read by the core among them.
 * A failure is written to the console with its cause, then passed on to the page, which says it.
 */
export async function loadGameData(
	version: string = GAME_VERSION,
	language: string = GAME_LANGUAGE
): Promise<GameData> {
	try {
		const [gems, ascendancies, bases, uniques, passiveTexts, passiveTree] = await Promise.all([
			load(gemFiles, version, `${language}/gems.json`).then(byExactKey),
			load(ascendancyFiles, version, `${language}/ascendancies.json`).then(byExactKey),
			load(baseFiles, version, `${language}/bases.json`).then(byExactKey),
			load(uniqueFiles, version, `${language}/uniques.json`).then(byExactKey),
			load(passiveTextFiles, version, `${language}/passives.json`).then(byExactKey),
			loadTree(version)
		]);
		const item = (hinted: HintedItem): ItemOfTheGame | undefined => {
			switch (hinted.kind) {
				case 'unique': {
					const unique = uniques.get(hinted.name);
					return unique === undefined ? undefined : { foundIn: 'uniques', unique };
				}
				case 'named': {
					const base = bases.get(hinted.name);
					return base === undefined ? undefined : { foundIn: 'bases', base };
				}
				case 'unnamed':
					return undefined;
				default:
					// A kind added to `HintedItem` and not looked up here stops the type check.
					hinted satisfies never;
					return undefined;
			}
		};
		return {
			version,
			charms: { bases: charmNames(bases), uniques: charmNames(uniques) },
			passiveTree,
			gem: (id) => gems.get(id),
			ascendancy: (id) => ascendancies.get(id),
			passiveText: (textsId) => passiveTexts.get(textsId),
			portrait: (ascendancyId, side) =>
				ascendancies.has(ascendancyId)
					? portraitFiles[`./${version}/portraits/${portraitFile(ascendancyId, side)}`]
					: undefined,
			gemIcon: (gemId) => {
				const icon = gems.get(gemId)?.icon;
				// Built from the game data, a name SvelteKit can't check against the files of
				// `static/`, which the script writes with the same names (scripts/game-data/).
				return icon === undefined
					? undefined
					: asset(`${gemIconFolder(version)}/${icon}` as AssetPath);
			},
			item,
			itemImage: (hinted) => {
				const found = item(hinted);
				const image = found === undefined ? undefined : drawnItemOf(found).image;
				// Built from the game data, as the icon of a gem.
				return image === undefined
					? undefined
					: asset(`${itemImageFolder(version)}/${image}` as AssetPath);
			}
		};
	} catch (error) {
		console.error('game data: the files could not load', error);
		throw error;
	}
}
