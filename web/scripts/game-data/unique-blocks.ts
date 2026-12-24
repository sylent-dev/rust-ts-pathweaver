// The uniques of Path of Building (docs/game-data.md), `src/Data/Uniques/*.lua`: one block of plain
// text per unique between `[[` and `]]`, its name on its first line, then its base, the lines of its
// own (« Variant: Current », « Implicits: 1 », « League: … ») and its stats, each line maybe behind
// prefixes that say which variants, versions or groups it belongs to (`{variant:1,2}`,
// `{version:3}`, `{group:1}`) and its tags (`{tags:life}`), read as its own reader does
// (`src/Classes/Item.lua`). This file reads the blocks; unique-tooltips.ts chooses the lines shown.

import { arrayAt, objectAt, ShapeError, stringAt } from './json-shape.ts';

/** The variants, versions and groups a line of a block belongs to; a list absent is every one. */
export interface Selection {
	/** The numbers, from 1, of the `Variant:` lines of its block. */
	variants?: ReadonlySet<number>;
	/** The numbers, from 1, of the `Version:` lines of its block. */
	versions?: ReadonlySet<number>;
	/**
	 * The groups of variants chosen apart (`{group:1}`, Atziri's Splendour: a slot and a defence; a
	 * line of `{group:3,4}` is of both).
	 */
	groups?: ReadonlySet<number>;
}

/** A line of a block with the variants, versions and groups it belongs to. */
export interface SelectedLine {
	text: string;
	selection: Selection;
}

/** A unique of Path of Building, as its block writes it. */
export interface UniqueBlock {
	name: string;
	/** The names of its `Variant:` lines, in their order. */
	variants: string[];
	/** The names of its `Version:` lines, in their order. */
	versions: string[];
	/**
	 * How many variants are chosen beside the first (`Has Alt Variant: true`, then `Two`, `Three`):
	 * Mageblood, four Legacies of fourteen, has three.
	 */
	altVariantCount: number;
	/** Its bases, a line for each variant or version that changes it; none for a base the game data don't keep. */
	bases: SelectedLine[];
	/** Its first stats, those `Implicits: N` counts, whatever their variant. */
	implicits: SelectedLine[];
	/** Its other stats. */
	explicits: SelectedLine[];
}

/**
 * The names of the lines of a block's own, no stats (`Name: value`), read by Path of Building;
 * a line of another name before a colon is a stat (« Grants Skill: Level 20 Purity of Fire »).
 */
const OWN_LINE_NAMES: ReadonlySet<string> = new Set([
	'Allow Duplicate Variants',
	'Base Type Id',
	'Base Variant',
	'Crafted',
	'Has Alt Variant',
	'Has Alt Variant Two',
	'Has Alt Variant Three',
	'Has Alt Variant Four',
	'Has Alt Variant Five',
	'Implicits',
	'Item Level',
	'League',
	'LevelReq',
	'Limited to',
	'Quality',
	'Radius',
	'Selected Alt Variant',
	'Selected Alt Variant Two',
	'Selected Alt Variant Three',
	'Selected Alt Variant Four',
	'Selected Alt Variant Five',
	'Selected Base Variant',
	'Selected Variant',
	'Selected Variant Group',
	'Selected Version',
	'Sockets',
	'Source',
	'Variant',
	'Version'
]);

/**
 * The lines that say an item can no longer be modified, which Path of Building reads apart from its
 * stats (`src/Classes/Item.lua`): Kalandra's Touch is « Mirrored ».
 */
const UNMODIFIABLE_ITEM_LINES: ReadonlySet<string> = new Set([
	'Corrupted',
	'Twice Corrupted',
	'Mirrored',
	'Sanctified'
]);

/** The lines of a block that are no stats and have no colon: its requirements, and those that say it can no longer be modified. */
function isRequirementOrUnmodifiableLine(text: string): boolean {
	return text.startsWith('Requires ') || UNMODIFIABLE_ITEM_LINES.has(text);
}

/** The prefixes of a line, `{name}` or `{name:value}`, each read once. */
const PREFIX = /^\{([a-zA-Z]+)(?::([^}]*))?\}/;

/** The prefixes that choose the tooltips a line goes on, each with the field of {@link Selection} it sets. */
const SELECTION_PREFIXES = { variant: 'variants', version: 'versions', group: 'groups' } as const;

/** The name of a prefix that chooses tooltips. */
type SelectionPrefix = keyof typeof SELECTION_PREFIXES;

/** Whether a prefix chooses the tooltips a line goes on. */
function isSelectionPrefix(name: string): name is SelectionPrefix {
	return Object.hasOwn(SELECTION_PREFIXES, name);
}

/** The numbers of a list of a prefix, such as `1,2` of `{variant:1,2}`. */
function numbersOf(list: string, place: string): Set<number> {
	const numbers = list.split(',').map((number) => Number(number.trim()));
	if (numbers.some((number) => !Number.isInteger(number) || number < 1)) {
		throw new ShapeError(place, `a list of numbers from 1, not « ${list} »`);
	}
	return new Set(numbers);
}

/**
 * The marks of a line that don't choose which tooltip it goes on, as Path of Building reads them
 * (`src/Classes/Item.lua`): its tags (`{tags:life}`), and the marks of its own calculations found
 * in its uniques at the commit read (`{desecrated}`, `{unscalable}`).
 */
const MARKS_WITHOUT_SELECTION: ReadonlySet<string> = new Set(['tags', 'desecrated', 'unscalable']);

/**
 * A line without its prefixes, with what they select. Any other prefix stops the script rather
 * than put the line on every tooltip: a prefix of a base (`{base:1}`, of `Base Variant:`, none at
 * the commit read), a new one that would choose lines.
 */
export function selectedLine(line: string, place: string): SelectedLine {
	const selection: { variants?: Set<number>; versions?: Set<number>; groups?: Set<number> } = {};
	let text = line;
	for (let prefix = PREFIX.exec(text); prefix !== null; prefix = PREFIX.exec(text)) {
		const [whole, name, list = ''] = prefix;
		if (isSelectionPrefix(name)) {
			const field = SELECTION_PREFIXES[name];
			if (selection[field] !== undefined) {
				throw new ShapeError(place, `a line of one prefix ${name}, not « ${line} »`);
			}
			selection[field] = numbersOf(list, place);
		} else if (!MARKS_WITHOUT_SELECTION.has(name)) {
			const known = [...Object.keys(SELECTION_PREFIXES), ...MARKS_WITHOUT_SELECTION].join(', ');
			throw new ShapeError(place, `a line of the prefixes ${known}, not « ${line} »`);
		}
		text = text.slice(whole.length);
	}
	return { text: text.trim(), selection };
}

/** A line as its block writes it, its prefixes of selection before its text: `{variant:3}{group:1}Life`. */
export function writtenLine(line: SelectedLine): string {
	const prefixes = Object.entries(SELECTION_PREFIXES).flatMap(([name, field]) => {
		const numbers = line.selection[field];
		return numbers === undefined ? [] : [`{${name}:${[...numbers].join(',')}}`];
	});
	return `${prefixes.join('')}${line.text}`;
}

/** The number of `Implicits: N`, which may be 0. */
function implicitCountOf(value: string, place: string): number {
	const count = Number(value);
	if (value === '' || !Number.isInteger(count) || count < 0) {
		throw new ShapeError(place, `a number of implicits, not « ${value} »`);
	}
	return count;
}

/** The name and the value of a line of a block's own, or `undefined` for a stat. */
function ownLineOf(text: string): [name: string, value: string] | undefined {
	const colon = text.indexOf(':');
	const name = colon === -1 ? '' : text.slice(0, colon);
	return OWN_LINE_NAMES.has(name) ? [name, text.slice(colon + 1).trim()] : undefined;
}

/** Every line of a block, its bases, implicits and stats. */
export function linesOf(block: UniqueBlock): SelectedLine[] {
	return [...block.bases, ...block.implicits, ...block.explicits];
}

/**
 * Stops the script on a selection of a line it can't place, which tooltip it goes on being a guess:
 * a variant or a version its block doesn't have, or a group without a variant. Path of Building
 * (`src/Classes/Item.lua`) reports the first, on a line of a group (« references unknown variant »),
 * and the last (« Grouped item line has no variant »), and ignores the second.
 */
function checkSelections(block: UniqueBlock, place: string): void {
	for (const line of linesOf(block)) {
		const { variants, versions, groups } = line.selection;
		const linePlace = `${place}: « ${writtenLine(line)} »`;
		const unknownVariant = [...(variants ?? [])].find((variant) => variant > block.variants.length);
		if (unknownVariant !== undefined) {
			throw new ShapeError(
				linePlace,
				`variants among the ${String(block.variants.length)} of its block, not ${String(unknownVariant)}`
			);
		}
		const unknownVersion = [...(versions ?? [])].find((version) => version > block.versions.length);
		if (unknownVersion !== undefined) {
			throw new ShapeError(
				linePlace,
				`versions among the ${String(block.versions.length)} of its block, not ${String(unknownVersion)}`
			);
		}
		if (groups !== undefined && variants === undefined) {
			throw new ShapeError(linePlace, 'a group with its variants');
		}
	}
}

/**
 * Stops the script on a line of prefixes alone (`{variant:98}{group:3}`), which Path of Building
 * writes for an option without a stat (« None ») and never shows: read as a line, it would be an
 * empty stat, counted among the implicits. Only a jewel has one at the commit read, a block without
 * a base here, which the website doesn't keep.
 */
function checkTexts(block: UniqueBlock, place: string): void {
	const emptyLine = linesOf(block).find((line) => line.text === '');
	if (block.bases.length > 0 && emptyLine !== undefined) {
		throw new ShapeError(`${place}: « ${writtenLine(emptyLine)} »`, 'a line with a text');
	}
}

/**
 * One block: its name, then each line one of its own, a base (a name of `baseNames`, maybe behind a
 * prefix), or a stat, the first `Implicits: N` of them its implicits.
 */
function uniqueBlock(text: string, baseNames: ReadonlySet<string>, place: string): UniqueBlock {
	const [name = '', ...lines] = text
		.split(/\r?\n/)
		.map((line) => line.trim())
		.filter((line) => line !== '');
	const block: UniqueBlock = {
		name,
		variants: [],
		versions: [],
		altVariantCount: 0,
		bases: [],
		implicits: [],
		explicits: []
	};
	let implicitCount = 0;
	for (const line of lines) {
		const linePlace = `${place} (${name}): « ${line} »`;
		const selected = selectedLine(line, linePlace);
		const ownLine = ownLineOf(selected.text);
		if (ownLine !== undefined) {
			const [ownLineName, value] = ownLine;
			if (ownLineName === 'Variant') {
				block.variants.push(value);
			} else if (ownLineName === 'Version') {
				block.versions.push(value);
			} else if (ownLineName.startsWith('Has Alt Variant')) {
				if (value !== 'true') {
					throw new ShapeError(linePlace, `« true », not « ${value} »`);
				}
				block.altVariantCount += 1;
			} else if (ownLineName === 'Implicits') {
				implicitCount = implicitCountOf(value, linePlace);
			}
		} else if (baseNames.has(selected.text)) {
			block.bases.push(selected);
		} else if (!isRequirementOrUnmodifiableLine(selected.text)) {
			(block.implicits.length < implicitCount ? block.implicits : block.explicits).push(selected);
		}
	}
	checkSelections(block, `${place} (${name})`);
	checkTexts(block, `${place} (${name})`);
	return block;
}

/**
 * The blocks of a file of uniques of Path of Building, each with the bases it names among
 * `baseNames`, those of the game data: a unique the website doesn't keep (a jewel) has none.
 */
export function uniqueBlocks(
	fileText: string,
	baseNames: ReadonlySet<string>,
	file: string
): UniqueBlock[] {
	return [...fileText.matchAll(/\[\[(.*?)\]\]/gs)].map((match, index) =>
		uniqueBlock(match[1] ?? '', baseNames, `${file}, block ${String(index + 1)}`)
	);
}

/**
 * The files of uniques of a listing of the folder `src/Data/Uniques` by the API of GitHub: its
 * `.lua` files, not the folder `Special/`, whose uniques Path of Building builds by code
 * (Grip of Kulemak, Loreweave), which the script can't read.
 */
export function uniqueFileNames(listing: unknown): string[] {
	return arrayAt(listing, 'the folder of uniques').flatMap((value, index) => {
		const entry = objectAt(value, `the folder of uniques[${String(index)}]`);
		const name = stringAt(entry.name, `the folder of uniques[${String(index)}].name`);
		return entry.type === 'file' && name.endsWith('.lua') ? [name] : [];
	});
}
