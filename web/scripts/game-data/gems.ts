// The gems of the game data, from RePoE (docs/game-data.md): `skill_gems.json` gives their names,
// kinds, colours and tags, `skills.json` the description of the skill a gem grants, `gem_tags.json`
// the words of the game for each tag, and `base_items.json` the image of the item of a lineage
// support; the icons are named by gem-icons.ts and copied by game-art.ts.

import type { Attribute, Gem, GemAttributes, GemKind, Gems } from '#lib/game-data/format.ts';
import type { ArtFiles } from './game-art.ts';
import { gameWords } from '#lib/game-data/game-words.ts';
import { gemIconPath, gemIcons } from './gem-icons.ts';
import { itemImagePath } from './items.ts';
import {
	arrayAt,
	type JsonObject,
	numberAt,
	objectAt,
	optionalBooleanAt,
	optionalStringAt,
	ShapeError,
	stringAt
} from './json-shape.ts';

/** The attributes in the order of the game, which orders the two of a gem shared between them. */
const ATTRIBUTES: readonly Attribute[] = ['strength', 'dexterity', 'intelligence'];

/** The attribute of each colour of RePoE; « w » is a gem without one, or shared between several. */
const COLOUR_ATTRIBUTES: Readonly<Record<string, Attribute | null>> = {
	r: 'strength',
	g: 'dexterity',
	b: 'intelligence',
	w: null
};

/** The kind of a gem, from its `gem_type` and `is_lineage`. */
export function gemKind(gemType: string, isLineage: boolean, place: string): GemKind {
	switch (gemType) {
		case 'active':
			return 'skill';
		case 'spirit':
			return 'spirit';
		case 'support':
			return isLineage ? 'lineage' : 'support';
		default:
			throw new ShapeError(`${place}.gem_type`, `active, spirit or support, not « ${gemType} »`);
	}
}

/**
 * The attributes of the colour of a gem: the one of its colour, even when its weights lean to
 * another too (25/75, Malice); for « w », the two its `requirement_weights` share half and half
 * (114 gems, `specs.md`, Skills), or none.
 */
export function gemAttributes(
	colour: string,
	weights: Readonly<Record<Attribute, number>>,
	place: string
): GemAttributes {
	if (!Object.hasOwn(COLOUR_ATTRIBUTES, colour)) {
		throw new ShapeError(`${place}.color`, `r, g, b or w, not « ${colour} »`);
	}
	const attribute = COLOUR_ATTRIBUTES[colour];
	if (attribute) {
		return [attribute];
	}
	const [first, second, ...others] = ATTRIBUTES.filter((name) => weights[name] > 0);
	if (first && second && others.length === 0 && weights[first] === weights[second]) {
		return [first, second];
	}
	return [];
}

/** The weight of each attribute of a gem, `requirement_weights` of RePoE. */
function weightsAt(value: unknown, place: string): Record<Attribute, number> {
	const weights = objectAt(value, place);
	return {
		strength: numberAt(weights.strength, `${place}.strength`),
		dexterity: numberAt(weights.dexterity, `${place}.dexterity`),
		intelligence: numberAt(weights.intelligence, `${place}.intelligence`)
	};
}

/**
 * The tags of a gem that say its kind, which its `kind` says already: the cards leave the kind
 * out for now (specs.md, Skills; the owner, 2026-11-20, will see how to bring it back). By their
 * ids, the same in every language.
 */
const KIND_TAG_IDS: ReadonlySet<string> = new Set(['support', 'lineage']);

/**
 * The tags of a gem as the game names them, without those of its kind (`KIND_TAG_IDS`); a tag
 * the game hides (`strength`) has no name, and a tag missing from `gem_tags.json` stops the
 * script rather than vanish from the page.
 */
function tagNames(
	tags: unknown,
	names: Readonly<Record<string, unknown>>,
	place: string
): string[] {
	return arrayAt(tags, place).flatMap((value, index) => {
		const tag = stringAt(value, `${place}[${index}]`);
		if (!Object.hasOwn(names, tag)) {
			throw new ShapeError('gem_tags', `a tag « ${tag} », which ${place} names`);
		}
		const name = optionalStringAt(names[tag], `gem_tags.${tag}`);
		return name === undefined || KIND_TAG_IDS.has(tag) ? [] : [gameWords(name)];
	});
}

/** A text of the game as the page shows it, or `undefined` when there is none. */
function shownText(text: string | undefined): string | undefined {
	const words = gameWords(text ?? '');
	return words === '' ? undefined : words;
}

/**
 * The description of a gem: the text of a support, or that of the first skill a gem grants;
 * `undefined` when the game data have none (76 gems of 1,191 in RePoE at 0.5.5.10). A skill
 * granted that `skills.json` doesn't have stops the script.
 */
function description(
	entry: Readonly<Record<string, unknown>>,
	kind: GemKind,
	skills: Readonly<Record<string, unknown>>,
	place: string
): string | undefined {
	if (kind === 'support' || kind === 'lineage') {
		return shownText(optionalStringAt(entry.support_text, `${place}.support_text`));
	}
	const [granted] = arrayAt(entry.grants_skills ?? [], `${place}.grants_skills`);
	if (granted === undefined) {
		return undefined;
	}
	const id = stringAt(granted, `${place}.grants_skills[0]`);
	if (!Object.hasOwn(skills, id)) {
		throw new ShapeError('skills', `a skill « ${id} », which ${place}.grants_skills names`);
	}
	const skill = objectAt(skills[id], `skills.${id}`);
	const active = objectAt(skill.active_skill, `skills.${id}.active_skill`);
	return shownText(optionalStringAt(active.description, `skills.${id}.active_skill.description`));
}

/** The tables of RePoE a gem of `skill_gems.json` is read with. */
interface GemTables {
	/** `skills.json`, by the id of the skill. */
	skills: JsonObject;
	/** `gem_tags.json`, by the id of the tag. */
	tags: JsonObject;
	/** `base_items.json`, by the id of the gem. */
	baseItems: JsonObject;
}

/**
 * The path of the art of a gem in the files of the game: its icon, or, for a lineage support, the
 * image of its item, the art of its own the game gives it (of 102 at 1.0.1, the icon of 39 is a
 * blank gem, that of 19 the one of an ordinary support, and 40 have none; the image of the item of
 * three is still a blank gem).
 */
function gemArtPath(
	id: string,
	entry: JsonObject,
	kind: GemKind,
	baseItems: JsonObject
): string | undefined {
	if (kind !== 'lineage') {
		return gemIconPath(entry.icon_dds_file, `skill_gems.${id}.icon_dds_file`);
	}
	const itemPlace = `base_items.${id}`;
	return itemImagePath(objectAt(baseItems[id], itemPlace), itemPlace);
}

/** The gem of an id of `skill_gems.json`, its icon added to `icons`. */
function convertGem(id: string, value: unknown, tables: GemTables, icons: ArtFiles): Gem {
	const place = `skill_gems.${id}`;
	const entry = objectAt(value, place);
	const kind = gemKind(
		stringAt(entry.gem_type, `${place}.gem_type`),
		optionalBooleanAt(entry.is_lineage, `${place}.is_lineage`),
		place
	);
	const gem: Gem = {
		name: stringAt(
			objectAt(entry.base_item, `${place}.base_item`).display_name,
			`${place}.base_item.display_name`
		),
		kind,
		attributes: gemAttributes(
			stringAt(entry.color, `${place}.color`),
			weightsAt(entry.requirement_weights, `${place}.requirement_weights`),
			place
		),
		tags: tagNames(entry.tags, tables.tags, `${place}.tags`)
	};
	const text = description(entry, kind, tables.skills, place);
	if (text !== undefined) {
		gem.description = text;
	}
	const iconPath = gemArtPath(id, entry, kind, tables.baseItems);
	if (iconPath !== undefined) {
		gem.icon = icons.add(iconPath);
	}
	return gem;
}

/** Every gem of the game by its id, from the four files of RePoE, and the icons they name. */
export function convertGems(
	skillGems: unknown,
	skills: unknown,
	gemTags: unknown,
	baseItems: unknown
): { gems: Gems; icons: ArtFiles } {
	const tables: GemTables = {
		skills: objectAt(skills, 'skills'),
		tags: objectAt(gemTags, 'gem_tags'),
		baseItems: objectAt(baseItems, 'base_items')
	};
	const icons = gemIcons();
	const gems: Gems = {};
	for (const [id, entry] of Object.entries(objectAt(skillGems, 'skill_gems'))) {
		gems[id] = convertGem(id, entry, tables, icons);
	}
	return { gems, icons };
}
