// What the tooltip of a unique says in the game (docs/game-data.md): its base, its implicits and
// its stats at the current version of the game, chosen among the lines of its block of Path of
// Building (unique-blocks.ts). A `Version:` of the block is a version of the game, the last the
// current one. A `Variant:` is either a version too (« Pre 0.4.0 », « Current »), or an option the
// player chooses (Guiding Palm: « Fire », « Cold », « Lightning »), an older one marked « (Pre …) »:
// the options of today are all kept, by name, rather than one shown as if it were the item.

import type {
	Items,
	UniqueChoice,
	UniqueOption,
	UniqueTooltip,
	Uniques
} from '#lib/game-data/format.ts';
import { ShapeError } from './json-shape.ts';
import type { SelectedLine, UniqueBlock } from './unique-blocks.ts';

/** A variant of an older version of the game: « Pre 0.4.0 », typed « Pre 0.2.0F » or « Pre 0.4.0. » at times. */
const OUTDATED_VERSION_VARIANT = /^Pre \d\S*$/;

/** A variant of a version of the game not marked older: « 0.5.0 », « Current ». */
const VERSION_VARIANT = /^(\d+(\.\d+)+|Current)$/;

/** An option of an older version of the game: « Fire (Pre 0.2.1 ) ». */
const OUTDATED_OPTION = /\(Pre [^)]*\)$/;

/** What a variant of a block is. */
type VariantKind = 'outdatedVersion' | 'version' | 'outdatedOption' | 'option';

/** What a variant is, from its name. */
export function variantKind(name: string): VariantKind {
	if (OUTDATED_VERSION_VARIANT.test(name)) {
		return 'outdatedVersion';
	}
	if (VERSION_VARIANT.test(name)) {
		return 'version';
	}
	return OUTDATED_OPTION.test(name) ? 'outdatedOption' : 'option';
}

/** An option of today among the variants of a block: its place, from 1, and its name. */
interface VariantOption {
	place: number;
	name: string;
}

/** One choice among the variants of a block: its options, and how many are taken. */
interface ChoiceAmongVariants {
	options: VariantOption[];
	chosenCount: number;
}

/** What the tooltip shows of a block: its current version and variant, and its choices. */
interface CurrentVersionAndChoices {
	/** The last `Version:`; absent without one. */
	version?: number;
	/** The last variant that is a version not marked older (« Current »); absent without one. */
	versionVariant?: number;
	choices: ChoiceAmongVariants[];
}

/** The variants of a block by what they are: the places of its versions not marked older, and its options of today. */
function variantsByKind(block: UniqueBlock): {
	versionPlaces: number[];
	options: VariantOption[];
} {
	const versionPlaces: number[] = [];
	const options: VariantOption[] = [];
	block.variants.forEach((name, index) => {
		const place = index + 1;
		switch (variantKind(name)) {
			case 'version':
				versionPlaces.push(place);
				break;
			case 'option':
				options.push({ place, name });
				break;
			case 'outdatedVersion':
			case 'outdatedOption':
				break;
		}
	});
	return { versionPlaces, options };
}

/** Every line of a block, its bases, implicits and stats. */
function linesOf(block: UniqueBlock): SelectedLine[] {
	return [...block.bases, ...block.implicits, ...block.explicits];
}

/**
 * The group of each variant of a block, from the lines that name both (`{variant:3}{group:1}`). A
 * line of several groups, or a variant of two, stops the script: which choice it belongs to would
 * be a guess.
 */
function groupsOfVariants(block: UniqueBlock, place: string): Map<number, number> {
	const groups = new Map<number, number>();
	for (const line of linesOf(block)) {
		const lineGroups = [...(line.selection.groups ?? [])];
		const [group] = lineGroups;
		if (group === undefined) {
			continue;
		}
		if (lineGroups.length > 1) {
			throw new ShapeError(place, `a line of one group, not « ${line.text} »`);
		}
		for (const variant of line.selection.variants ?? []) {
			if ((groups.get(variant) ?? group) !== group) {
				throw new ShapeError(place, `a variant of one group, not the variant ${String(variant)}`);
			}
			groups.set(variant, group);
		}
	}
	return groups;
}

/**
 * The choices of a block among its options of today: one choice per group when its lines name
 * groups, each taking one, every option in a group; else one choice taking one, beside the variant
 * of a version, and one more for each `Has Alt Variant` (Mageblood: four of fourteen; Morior
 * Invictus, whose main variant, its last, is its current version: three).
 */
function choicesOf(
	block: UniqueBlock,
	options: VariantOption[],
	versionVariant: number | undefined,
	place: string
): ChoiceAmongVariants[] {
	if (options.length === 0) {
		return [];
	}
	const groups = groupsOfVariants(block, place);
	if (groups.size > 0) {
		const byGroup = Map.groupBy(options, (option) => {
			const group = groups.get(option.place);
			if (group === undefined) {
				throw new ShapeError(
					place,
					`a group for the option « ${option.name} » of a block of groups`
				);
			}
			return group;
		});
		return [...byGroup.entries()]
			.sort(([first], [second]) => first - second)
			.map(([, groupOptions]) => ({ options: groupOptions, chosenCount: 1 }));
	}
	const chosenCount = block.altVariantCount + (versionVariant === undefined ? 1 : 0);
	if (chosenCount === 0) {
		throw new ShapeError(place, `a number of options to choose among ${block.variants.join(', ')}`);
	}
	return [{ options, chosenCount }];
}

/**
 * Stops the script on a line that names the options of two choices (a slot of Atziri's Splendour
 * and a defence): whether it goes on one or on the other would be a guess.
 */
function checkEachLineNamesOneChoice(
	block: UniqueBlock,
	choices: ChoiceAmongVariants[],
	place: string
): void {
	for (const line of linesOf(block)) {
		const { variants } = line.selection;
		const namedChoices = choices.filter((choice) =>
			choice.options.some((option) => variants?.has(option.place))
		);
		if (namedChoices.length > 1) {
			throw new ShapeError(place, `a line of the options of one choice, not « ${line.text} »`);
		}
	}
}

/** The current version, variant and choices of a block. */
function currentVersionAndChoices(block: UniqueBlock, place: string): CurrentVersionAndChoices {
	const { versionPlaces, options } = variantsByKind(block);
	const versionVariant = versionPlaces.at(-1);
	const choices = choicesOf(block, options, versionVariant, place);
	checkEachLineNamesOneChoice(block, choices, place);
	return {
		version: block.versions.length === 0 ? undefined : block.versions.length,
		versionVariant,
		choices
	};
}

/** Which tooltips a line goes on: every one, none (an older version), or those of some options. */
type LineScope =
	{ kind: 'everywhere' } | { kind: 'nowhere' } | { kind: 'options'; optionPlaces: number[] };

/**
 * Where a line goes: a line of an older version nowhere; a line of no variant, of the current
 * version variant (the main variant of Morior Invictus, beside its options), or of every option of
 * its choice (Guiding Palm, « {variant:4,5,6} ») everywhere; else on each option of today it names,
 * all of one choice (`checkEachLineNamesOneChoice`).
 */
function lineScope(line: SelectedLine, current: CurrentVersionAndChoices): LineScope {
	const { variants, versions } = line.selection;
	if (versions !== undefined && (current.version === undefined || !versions.has(current.version))) {
		return { kind: 'nowhere' };
	}
	if (
		variants === undefined ||
		(current.versionVariant !== undefined && variants.has(current.versionVariant))
	) {
		return { kind: 'everywhere' };
	}
	for (const choice of current.choices) {
		const namedPlaces = choice.options
			.map((option) => option.place)
			.filter((optionPlace) => variants.has(optionPlace));
		if (namedPlaces.length === choice.options.length) {
			return { kind: 'everywhere' };
		}
		if (namedPlaces.length > 0) {
			return { kind: 'options', optionPlaces: namedPlaces };
		}
	}
	return { kind: 'nowhere' };
}

/**
 * The base of the tooltip: the one of every tooltip, or, when none is written for the current
 * version, the last (`hasNoCurrentBase`).
 */
function tooltipBase(
	block: UniqueBlock,
	current: CurrentVersionAndChoices,
	place: string
): { base: string; hasNoCurrentBase: boolean } {
	const currentBase = block.bases.find((line) => lineScope(line, current).kind === 'everywhere');
	const base = currentBase ?? block.bases.at(-1);
	if (base === undefined) {
		throw new ShapeError(place, `a base the game data know in the block of « ${block.name} »`);
	}
	return { base: base.text, hasNoCurrentBase: currentBase === undefined };
}

/** The texts of the lines that go on every tooltip. */
function textsEverywhere(lines: SelectedLine[], current: CurrentVersionAndChoices): string[] {
	return lines
		.filter((line) => lineScope(line, current).kind === 'everywhere')
		.map((line) => line.text);
}

/** The texts of the lines that go on the tooltip of one option. */
function textsOfOption(
	lines: SelectedLine[],
	current: CurrentVersionAndChoices,
	option: VariantOption
): string[] {
	return lines
		.filter((line) => {
			const scope = lineScope(line, current);
			return scope.kind === 'options' && scope.optionPlaces.includes(option.place);
		})
		.map((line) => line.text);
}

/**
 * The tooltip of a unique, from its block, and whether its base is the last written for want of
 * one of the current version (Voll's Protector, whose current base Path of Building writes for its
 * second variant of three alone, at its commit read), which the script prints.
 */
export function uniqueTooltip(
	block: UniqueBlock,
	place: string
): { tooltip: UniqueTooltip; hasNoCurrentBase: boolean } {
	const current = currentVersionAndChoices(block, place);
	const { base, hasNoCurrentBase } = tooltipBase(block, current, place);
	const tooltip: UniqueTooltip = {
		base,
		implicits: textsEverywhere(block.implicits, current),
		explicits: textsEverywhere(block.explicits, current)
	};
	if (current.choices.length > 0) {
		tooltip.choices = current.choices.map(({ options, chosenCount }): UniqueChoice => ({
			chosenCount,
			options: options.map((option): UniqueOption => ({
				name: option.name,
				implicits: textsOfOption(block.implicits, current, option),
				explicits: textsOfOption(block.explicits, current, option)
			}))
		}));
	}
	return { tooltip, hasNoCurrentBase };
}

/** The uniques with their tooltips, and those whose base is the last written for want of a current one. */
export interface UniquesWithTooltips {
	uniques: Uniques;
	uniquesWithoutACurrentBase: string[];
}

/**
 * The uniques with their tooltips from the blocks of Path of Building, each item class that of its
 * base (« One Hand Mace » where RePoE says « Mace »); a unique without a block keeps the item class
 * of RePoE and has no tooltip (the new ones of a version, for about ten days, and those it builds
 * by code). The blocks of the uniques the website doesn't keep (the jewels) are left out; a unique
 * written twice keeps its first block.
 */
export function withTooltips(
	uniques: Uniques,
	blocks: readonly UniqueBlock[],
	bases: Items,
	place: string
): UniquesWithTooltips {
	const tooltips = new Map<string, UniqueTooltip>();
	const uniquesWithoutACurrentBase: string[] = [];
	for (const block of blocks) {
		if (Object.hasOwn(uniques, block.name) && !tooltips.has(block.name)) {
			const { tooltip, hasNoCurrentBase } = uniqueTooltip(block, `${place} (${block.name})`);
			tooltips.set(block.name, tooltip);
			if (hasNoCurrentBase) {
				uniquesWithoutACurrentBase.push(block.name);
			}
		}
	}
	const uniquesWithTooltips = Object.fromEntries(
		Object.entries(uniques).map(([name, unique]) => {
			const tooltip = tooltips.get(name);
			if (tooltip === undefined) {
				return [name, unique];
			}
			const baseItemClass = Object.hasOwn(bases, tooltip.base)
				? bases[tooltip.base]?.itemClass
				: undefined;
			return [name, { ...unique, itemClass: baseItemClass ?? unique.itemClass, tooltip }];
		})
	);
	return {
		uniques: uniquesWithTooltips,
		uniquesWithoutACurrentBase: uniquesWithoutACurrentBase.sort()
	};
}
