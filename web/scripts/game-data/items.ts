// The items a hint of the inventory may name, from RePoE (docs/game-data.md): `base_items.json`
// gives the bases and `uniques.json` the uniques, each with its kind, its size in cells and the
// path of its art; `item_classes.json` the words of the game for each kind. A hint names an item
// by its name, so both tables are by name; the images are copied apart (game-art.ts).

import type { Item, Items } from '#lib/game-data/format.ts';
import { ArtFiles, artFileName } from './game-art.ts';
import { gameWords } from './game-words.ts';
import { type JsonObject, numberAt, objectAt, ShapeError, stringAt } from './json-shape.ts';

/**
 * The classes of `item_classes.json` of the items that go into a slot of the inventory: the
 * weapons, the offhands, the armours, the jewellery, the flasks and the charms (`UtilityFlask`),
 * not the jewels, which go into the tree, nor the currency, the gems or the maps.
 */
export const EQUIPMENT_CLASSES: ReadonlySet<string> = new Set([
	'Amulet',
	'Belt',
	'Body Armour',
	'Boots',
	'Bow',
	'Buckler',
	'Claw',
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
	'Shield',
	'Spear',
	'Staff',
	'Talisman',
	'Trinket',
	'Two Hand Axe',
	'Two Hand Mace',
	'Two Hand Sword',
	'UtilityFlask',
	'Wand',
	'Warstaff'
]);

/**
 * The kinds `uniques.json` writes in words of its own rather than as a class of
 * `item_classes.json` (RePoE at 0.5.5.10): « Focii » for the foci, « Mace » for the maces of one
 * hand and of two.
 */
const UNIQUE_KINDS: Readonly<Record<string, string>> = {
	Charm: 'Charm',
	Flask: 'Flask',
	Focii: 'Focus',
	Mace: 'Mace'
};

/**
 * The release states of `base_items.json` kept, in the order a name shared by several bases is
 * taken in: the base of the game before the art of a unique (« Golden Visage », `unique_only`) and
 * an older one (`legacy`).
 */
const RELEASE_STATES: readonly string[] = ['released', 'unique_only', 'legacy'];

/** The release state of a base the game doesn't have yet, left out. */
const UNRELEASED = 'unreleased';

/** The items of the game by name, the images they name, and the names several entries share. */
export interface ConvertedItems {
	bases: Items;
	uniques: Items;
	images: ArtFiles;
	/** The names several bases, or several uniques, share: each is the first of its entries. */
	sharedNames: string[];
}

/** The name of the file of the image of an item, after its path under `2DItems/`. */
export function itemImageFile(ddsPath: string): string {
	return artFileName(ddsPath, '2DItems/');
}

/** The path of the art of an item in the files of the game, `visual_identity.dds_file`. */
function artPath(entry: JsonObject, place: string): string {
	const visual = objectAt(entry.visual_identity, `${place}.visual_identity`);
	const ddsPath = stringAt(visual.dds_file, `${place}.visual_identity.dds_file`);
	if (!/[^/]\.dds$/i.test(ddsPath)) {
		throw new ShapeError(
			`${place}.visual_identity.dds_file`,
			`the path of a .dds file, not « ${ddsPath} »`
		);
	}
	return ddsPath;
}

/** An entry of a table as the page draws it, its image added to `images`. */
function item(entry: JsonObject, kind: string, images: ArtFiles, place: string): Item {
	return {
		kind,
		widthInCells: numberAt(entry.inventory_width, `${place}.inventory_width`),
		heightInCells: numberAt(entry.inventory_height, `${place}.inventory_height`),
		image: images.add(artPath(entry, place))
	};
}

/** The kind of the items of a class of `item_classes.json`, its `category` in the words of the game. */
function classKind(classes: JsonObject, itemClass: string): string {
	const entry = objectAt(classes[itemClass], `item_classes.${itemClass}`);
	return gameWords(stringAt(entry.category, `item_classes.${itemClass}.category`));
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
 * The place of the release state of a base in {@link RELEASE_STATES}, `undefined` for a base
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

/** The bases of the equipment by name: for a name several share, the most released, then the first by id. */
function convertBases(
	baseItems: JsonObject,
	classes: JsonObject,
	images: ArtFiles,
	sharedNames: Set<string>
): Items {
	const candidates: (Candidate & { rank: number })[] = [];
	for (const [id, value] of Object.entries(baseItems)) {
		const place = `base_items.${id}`;
		const entry = objectAt(value, place);
		const itemClass = stringAt(entry.item_class, `${place}.item_class`);
		const rank = EQUIPMENT_CLASSES.has(itemClass) ? releaseRank(entry, place) : undefined;
		if (rank !== undefined) {
			candidates.push({ id, entry, place, rank });
		}
	}
	candidates.sort((first, second) => first.rank - second.rank || byId(first, second));
	const bases: Items = {};
	for (const [name, { entry, place }] of firstByName(candidates, sharedNames)) {
		const itemClass = stringAt(entry.item_class, `${place}.item_class`);
		bases[name] = item(entry, classKind(classes, itemClass), images, place);
	}
	return bases;
}

/**
 * The kind of a unique, from its `item_class`: the words of its class, or of {@link UNIQUE_KINDS};
 * `undefined` for a class of `item_classes.json` that isn't equipment (a jewel); any other stops
 * the script.
 */
function uniqueKind(classes: JsonObject, itemClass: string, place: string): string | undefined {
	if (Object.hasOwn(UNIQUE_KINDS, itemClass)) {
		return UNIQUE_KINDS[itemClass];
	}
	if (Object.hasOwn(classes, itemClass)) {
		return EQUIPMENT_CLASSES.has(itemClass) ? classKind(classes, itemClass) : undefined;
	}
	throw new ShapeError(`${place}.item_class`, `a class of item_classes, not « ${itemClass} »`);
}

/** The uniques of the equipment by name, without their alternate art: for a name several share, the first by id. */
function convertUniques(
	uniqueItems: JsonObject,
	classes: JsonObject,
	images: ArtFiles,
	sharedNames: Set<string>
): Items {
	const candidates: (Candidate & { kind: string })[] = [];
	for (const [id, value] of Object.entries(uniqueItems)) {
		const place = `uniques.${id}`;
		const entry = objectAt(value, place);
		if (entry.is_alternate_art === true) {
			continue;
		}
		const kind = uniqueKind(classes, stringAt(entry.item_class, `${place}.item_class`), place);
		if (kind !== undefined) {
			candidates.push({ id, entry, place, kind });
		}
	}
	candidates.sort(byId);
	const uniques: Items = {};
	for (const [name, { entry, place, kind }] of firstByName(candidates, sharedNames)) {
		uniques[name] = item(entry, kind, images, place);
	}
	return uniques;
}

/** The bases and the uniques of the equipment by name, from the three files of RePoE. */
export function convertItems(
	baseItems: unknown,
	uniqueItems: unknown,
	itemClasses: unknown
): ConvertedItems {
	const classes = objectAt(itemClasses, 'item_classes');
	const images = new ArtFiles(itemImageFile);
	const sharedNames = new Set<string>();
	const bases = convertBases(objectAt(baseItems, 'base_items'), classes, images, sharedNames);
	const uniques = convertUniques(objectAt(uniqueItems, 'uniques'), classes, images, sharedNames);
	return { bases, uniques, images, sharedNames: [...sharedNames].sort() };
}
