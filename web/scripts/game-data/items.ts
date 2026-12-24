// The items a hint of the inventory may name, from RePoE (docs/game-data.md): `base_items.json`
// gives the bases and `uniques.json` the uniques, each with the id of its item class, its size in
// cells and the path of its art; `item_classes.json` the words of the game for each item class. A
// hint names an item by its name, so both tables are by name; the images are copied apart
// (game-art.ts).

import type { DrawnItem, DrawnItems } from '#lib/game-data/format.ts';
import { ArtFiles, artFileName, isDdsFilePath } from './game-art.ts';
import { gameWords } from '#lib/game-data/game-words.ts';
import {
	type JsonObject,
	numberAt,
	objectAt,
	optionalBooleanAt,
	ShapeError,
	stringAt
} from './json-shape.ts';

/**
 * The ids of `item_classes.json` of the items that go into a slot of the inventory: the
 * weapons, the offhands, the armours, the jewellery, the flasks and the charms (`UtilityFlask`),
 * not the jewels, which go into the tree, nor the currency, the gems or the maps.
 */
export const EQUIPMENT_CLASS_IDS: ReadonlySet<string> = new Set([
	'Amulet',
	'Belt',
	'Body Armour',
	'Boots',
	'Bow',
	'Buckler',
	'Claw',
	'CrestShield',
	'Crossbow',
	'Dagger',
	'Flail',
	'Focus',
	'Gloves',
	'Helmet',
	'LifeFlask',
	'ManaFlask',
	'One Hand Axe',
	'One Hand Mace',
	'One Hand Sword',
	'Quiver',
	'Ring',
	'Sceptre',
	'Spear',
	'Staff',
	'Talisman',
	'Targe',
	'TowerShield',
	'TrapTool',
	'Trinket',
	'Two Hand Axe',
	'Two Hand Mace',
	'Two Hand Sword',
	'UtilityFlask',
	'Wand',
	'Warstaff'
]);

/**
 * The item classes `uniques.json` writes in words of its own rather than as an id of
 * `item_classes.json` (RePoE at 1.0.0.2.4), each with the words of the game: « Focii » for the foci,
 * « Mace » and « Sword » for the maces and the swords of one hand and of two, « Shield » for the
 * three classes of shields of 1.0 (`TowerShield`, `Targe`, `CrestShield`), one class `Shield`
 * until 0.5.
 */
const UNIQUE_ITEM_CLASSES: Readonly<Record<string, string>> = {
	Charm: 'Charm',
	Flask: 'Flask',
	Focii: 'Focus',
	Mace: 'Mace',
	Shield: 'Shield',
	Sword: 'Sword'
};

/**
 * The release states of `base_items.json` kept, in the order a name shared by several bases is
 * taken in: the base of the game before the art of a unique (« Golden Visage », `unique_only`) and
 * an older one (`legacy`).
 */
const RELEASE_STATES: readonly string[] = ['released', 'unique_only', 'legacy'];

/** The release state of a base the game doesn't have yet, left out. */
const UNRELEASED = 'unreleased';

/**
 * An item class of `item_classes.json` left out, not in {@link EQUIPMENT_CLASS_IDS}, and how many
 * bases and uniques are of it.
 */
export interface ClassLeftOut {
	classId: string;
	baseCount: number;
	uniqueCount: number;
}

/**
 * The items of the game by name, the images they name, the names several entries share, and the
 * item classes left out.
 */
export interface ConvertedItems {
	bases: DrawnItems;
	uniques: DrawnItems;
	images: ArtFiles;
	/** The names several bases, or several uniques, share: each is the first of its entries. */
	sharedNames: string[];
	/**
	 * The item classes of the bases and uniques left out, by id, printed by the script: a new class
	 * of equipment would be among them rather than stop it (the `update-poe2-data` skill).
	 */
	classesLeftOut: ClassLeftOut[];
}

/** The name of the file of the image of an item, after its path under `2DItems/`. */
export function itemImageFile(ddsPath: string): string {
	return artFileName(ddsPath, '2DItems/');
}

/** The images of the items, each named by {@link itemImageFile}. */
function itemImages(): ArtFiles {
	return new ArtFiles(itemImageFile);
}

/**
 * The path of the image of an item in the files of the game, `visual_identity.dds_file` of its entry
 * in `base_items.json` or `uniques.json`; any path not of a `.dds` file stops the script
 * ({@link isDdsFilePath}).
 */
export function itemImagePath(entry: JsonObject, place: string): string {
	const visual = objectAt(entry.visual_identity, `${place}.visual_identity`);
	const ddsPath = stringAt(visual.dds_file, `${place}.visual_identity.dds_file`);
	if (!isDdsFilePath(ddsPath)) {
		throw new ShapeError(
			`${place}.visual_identity.dds_file`,
			`the path of a .dds file, not « ${ddsPath} »`
		);
	}
	return ddsPath;
}

/** An entry of a table of RePoE as the page draws it, with its item class, its image added to `images`. */
function drawnItem(
	entry: JsonObject,
	itemClass: string,
	images: ArtFiles,
	place: string
): DrawnItem {
	return {
		itemClass,
		widthInCells: numberAt(entry.inventory_width, `${place}.inventory_width`),
		heightInCells: numberAt(entry.inventory_height, `${place}.inventory_height`),
		image: images.add(itemImagePath(entry, place))
	};
}

/** The item class of an id of `item_classes.json`, its `category` in the words of the game. */
function itemClassOf(itemClassTable: JsonObject, classId: string): string {
	const entry = objectAt(itemClassTable[classId], `item_classes.${classId}`);
	return gameWords(stringAt(entry.category, `item_classes.${classId}.category`));
}

/** An entry with its id and its place, to be sorted before it is kept. */
interface Candidate {
	id: string;
	entry: JsonObject;
	place: string;
}

/**
 * Each name with the first of its candidates in the order given; the names several share are
 * added to `sharedNames`.
 */
function firstByName<Entry extends Candidate>(
	candidates: Entry[],
	sharedNames: Set<string>
): Map<string, Entry> {
	const byName = new Map<string, Entry>();
	for (const candidate of candidates) {
		const name = stringAt(candidate.entry.name, `${candidate.place}.name`);
		if (byName.has(name)) {
			sharedNames.add(name);
		} else {
			byName.set(name, candidate);
		}
	}
	return byName;
}

/**
 * The rank of the release state of a base in {@link RELEASE_STATES}, `undefined` for a base
 * {@link UNRELEASED}; any other state stops the script.
 */
function releaseRank(entry: JsonObject, place: string): number | undefined {
	const state = stringAt(entry.release_state, `${place}.release_state`);
	const rank = RELEASE_STATES.indexOf(state);
	if (rank !== -1) {
		return rank;
	}
	if (state === UNRELEASED) {
		return undefined;
	}
	throw new ShapeError(
		`${place}.release_state`,
		`one of ${[...RELEASE_STATES, UNRELEASED].join(', ')}, not « ${state} »`
	);
}

/** The ids in the order of their digits, so that `FourSceptre6a` comes before `FourSceptre6b`. */
function byId(first: Candidate, second: Candidate): number {
	return first.id.localeCompare(second.id, 'en', { numeric: true });
}

/** Drawn items by name, and the item class id of each entry left out, not of the equipment. */
interface ConvertedTable {
	items: DrawnItems;
	leftOutClassIds: string[];
}

/** The bases of the equipment by name: for a name several share, the most released, then the first by id. */
function convertBases(
	baseItems: JsonObject,
	itemClassTable: JsonObject,
	images: ArtFiles,
	sharedNames: Set<string>
): ConvertedTable {
	const candidates: (Candidate & { classId: string; releaseRank: number })[] = [];
	const leftOutClassIds: string[] = [];
	for (const [id, value] of Object.entries(baseItems)) {
		const place = `base_items.${id}`;
		const entry = objectAt(value, place);
		const classId = stringAt(entry.item_class, `${place}.item_class`);
		if (!EQUIPMENT_CLASS_IDS.has(classId)) {
			leftOutClassIds.push(classId);
			continue;
		}
		const rank = releaseRank(entry, place);
		if (rank !== undefined) {
			candidates.push({ id, entry, place, classId, releaseRank: rank });
		}
	}
	candidates.sort((first, second) => first.releaseRank - second.releaseRank || byId(first, second));
	const bases: DrawnItems = {};
	for (const [name, { entry, place, classId }] of firstByName(candidates, sharedNames)) {
		bases[name] = drawnItem(entry, itemClassOf(itemClassTable, classId), images, place);
	}
	return { items: bases, leftOutClassIds };
}

/**
 * The item class of a unique, from its `item_class`: that of an id of `item_classes.json`, or of
 * {@link UNIQUE_ITEM_CLASSES}; `undefined` for an id of `item_classes.json` that isn't equipment (a
 * jewel); any other stops the script.
 */
function uniqueItemClass(
	itemClassTable: JsonObject,
	classId: string,
	place: string
): string | undefined {
	if (Object.hasOwn(UNIQUE_ITEM_CLASSES, classId)) {
		return UNIQUE_ITEM_CLASSES[classId];
	}
	if (Object.hasOwn(itemClassTable, classId)) {
		return EQUIPMENT_CLASS_IDS.has(classId) ? itemClassOf(itemClassTable, classId) : undefined;
	}
	throw new ShapeError(`${place}.item_class`, `a class of item_classes, not « ${classId} »`);
}

/** The uniques of the equipment by name, without their alternate art: for a name several share, the first by id. */
function convertUniques(
	uniqueItems: JsonObject,
	itemClassTable: JsonObject,
	images: ArtFiles,
	sharedNames: Set<string>
): ConvertedTable {
	const candidates: (Candidate & { itemClass: string })[] = [];
	const leftOutClassIds: string[] = [];
	for (const [id, value] of Object.entries(uniqueItems)) {
		const place = `uniques.${id}`;
		const entry = objectAt(value, place);
		if (optionalBooleanAt(entry.is_alternate_art, `${place}.is_alternate_art`)) {
			continue;
		}
		const classId = stringAt(entry.item_class, `${place}.item_class`);
		const itemClass = uniqueItemClass(itemClassTable, classId, place);
		if (itemClass === undefined) {
			leftOutClassIds.push(classId);
		} else {
			candidates.push({ id, entry, place, itemClass });
		}
	}
	candidates.sort(byId);
	const uniques: DrawnItems = {};
	for (const [name, { entry, place, itemClass }] of firstByName(candidates, sharedNames)) {
		uniques[name] = drawnItem(entry, itemClass, images, place);
	}
	return { items: uniques, leftOutClassIds };
}

/** The item classes left out, by id, with how many of the bases and of the uniques left out are of each. */
function classesLeftOut(baseClassIds: string[], uniqueClassIds: string[]): ClassLeftOut[] {
	return [...new Set([...baseClassIds, ...uniqueClassIds])].sort().map((classId) => ({
		classId,
		baseCount: baseClassIds.filter((id) => id === classId).length,
		uniqueCount: uniqueClassIds.filter((id) => id === classId).length
	}));
}

/** The bases and the uniques of the equipment by name, from the three files of RePoE. */
export function convertItems(
	baseItems: unknown,
	uniqueItems: unknown,
	itemClasses: unknown
): ConvertedItems {
	const itemClassTable = objectAt(itemClasses, 'item_classes');
	// A class the game removed would leave its bases, gone to new classes, out without a word.
	for (const classId of EQUIPMENT_CLASS_IDS) {
		if (!Object.hasOwn(itemClassTable, classId)) {
			throw new ShapeError('item_classes', `the class of equipment « ${classId} »`);
		}
	}
	const images = itemImages();
	const sharedNames = new Set<string>();
	const bases = convertBases(
		objectAt(baseItems, 'base_items'),
		itemClassTable,
		images,
		sharedNames
	);
	const uniques = convertUniques(
		objectAt(uniqueItems, 'uniques'),
		itemClassTable,
		images,
		sharedNames
	);
	return {
		bases: bases.items,
		uniques: uniques.items,
		images,
		sharedNames: [...sharedNames].sort(),
		classesLeftOut: classesLeftOut(bases.leftOutClassIds, uniques.leftOutClassIds)
	};
}
