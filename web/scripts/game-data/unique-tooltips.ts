// What the tooltip of a unique says in the game (docs/game-data.md): its base, its implicits and
// its stats at the current version of the game, chosen among the lines of its block of Path of
// Building (unique-blocks.ts). A `Version:` of the block is a version of the game, the last the
// current one. A `Variant:` is either a version too (« Pre 0.4.0 », « Current »), or an option the
// player chooses (Guiding Palm: « Fire », « Cold », « Lightning »), an older one marked « (Pre …) »:
// the options of today are all kept, by name, rather than one shown as if it were the item.

import type {
	DrawnItems,
	UniqueChoice,
	UniqueOption,
	UniqueTooltip,
	Uniques
} from '#lib/game-data/format.ts';
import { ShapeError } from './json-shape.ts';
import { linesOf, type SelectedLine, type UniqueBlock } from './unique-blocks.ts';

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

/** An option of today among the variants of a block: its number, from 1, and its name. */
interface VariantOption {
	variantNumber: number;
	name: string;
}

/** One choice among the variants of a block: its options, and how many are taken. */
interface ChoiceAmongVariants {
	/** The group of the block it is made of; absent for the one choice of a block without groups. */
	group?: number;
	options: VariantOption[];
	chosenCount: number;
}

/** The version of a block the tooltip shows. */
interface CurrentVersion {
	/** The number of the last `Version:`; absent without one. */
	versionNumber?: number;
	/**
	 * The number of the last variant that is a version not marked older (« Current »); absent
	 * without one.
	 */
	versionVariantNumber?: number;
}

/** What the tooltip shows of a block: its current version, and its choices. */
interface CurrentVersionAndChoices extends CurrentVersion {
	choices: ChoiceAmongVariants[];
}

/** The variants of a block by what they are: the numbers of its versions not marked older, and its options of today. */
function variantsByKind(block: UniqueBlock): {
	versionVariantNumbers: number[];
	options: VariantOption[];
} {
	const versionVariantNumbers: number[] = [];
	const options: VariantOption[] = [];
	block.variants.forEach((name, index) => {
		const variantNumber = index + 1;
		const kind = variantKind(name);
		switch (kind) {
			case 'version':
				versionVariantNumbers.push(variantNumber);
				break;
			case 'option':
				options.push({ variantNumber, name });
				break;
			case 'outdatedVersion':
			case 'outdatedOption':
				break;
			default:
				// A kind added to `VariantKind` and not sorted here stops the type check.
				kind satisfies never;
		}
	});
	return { versionVariantNumbers, options };
}

/** Whether a line is of the current version of its block: it names no version, or that one. */
function isOfTheCurrentVersion(line: SelectedLine, versionNumber: number | undefined): boolean {
	const { versions } = line.selection;
	return versions === undefined || (versionNumber !== undefined && versions.has(versionNumber));
}

/**
 * The choices of a block of groups, one per group, each taking one option, in the order of their
 * numbers: its options are the options of today that a line of the group names at the current
 * version, as Path of Building offers them (`IsVariantGroupOptionEligible`, `src/Classes/Item.lua`).
 * An option may be of two groups (the last two modifiers of The Unborn Lich are chosen among nearly
 * the same). A line of options without a group stops the script: Path of Building shows it on no
 * tooltip.
 */
function choicesOfGroups(
	block: UniqueBlock,
	options: VariantOption[],
	versionNumber: number | undefined,
	place: string
): ChoiceAmongVariants[] {
	const optionNumbersByGroup = new Map<number, Set<number>>();
	for (const line of linesOf(block)) {
		const { groups, variants } = line.selection;
		if (groups === undefined && variants !== undefined) {
			throw new ShapeError(
				place,
				`a group for a line of options of a block of groups, not « ${line.text} »`
			);
		}
		if (!isOfTheCurrentVersion(line, versionNumber)) {
			continue;
		}
		for (const group of groups ?? []) {
			const optionNumbers = optionNumbersByGroup.get(group) ?? new Set();
			optionNumbersByGroup.set(group, optionNumbers.union(variants ?? new Set()));
		}
	}
	return [...optionNumbersByGroup]
		.sort(([firstGroup], [secondGroup]) => firstGroup - secondGroup)
		.map(([group, optionNumbers]) => ({
			group,
			options: options.filter((option) => optionNumbers.has(option.variantNumber)),
			chosenCount: 1
		}))
		.filter((choice) => choice.options.length > 0);
}

/**
 * The choices of a block among its options of today: one per group when its lines name groups; else
 * one choice taking one, beside the variant of a version, and one more for each `Has Alt Variant`
 * (Mageblood: four of fourteen; Morior Invictus, whose main variant, its last, is its current
 * version: three).
 */
function choicesOf(
	block: UniqueBlock,
	options: VariantOption[],
	current: CurrentVersion,
	place: string
): ChoiceAmongVariants[] {
	if (options.length === 0) {
		return [];
	}
	if (linesOf(block).some((line) => line.selection.groups !== undefined)) {
		return choicesOfGroups(block, options, current.versionNumber, place);
	}
	const chosenCount = block.altVariantCount + (current.versionVariantNumber === undefined ? 1 : 0);
	if (chosenCount === 0) {
		throw new ShapeError(place, `a number of options to choose among ${block.variants.join(', ')}`);
	}
	return [{ options, chosenCount }];
}

/** The current version, variant and choices of a block. */
function currentVersionAndChoices(block: UniqueBlock, place: string): CurrentVersionAndChoices {
	const { versionVariantNumbers, options } = variantsByKind(block);
	const current: CurrentVersion = {
		versionNumber: block.versions.length === 0 ? undefined : block.versions.length,
		versionVariantNumber: versionVariantNumbers.at(-1)
	};
	return { ...current, choices: choicesOf(block, options, current, place) };
}

/** Whether a line names an option of a choice: its variant, in the group of the choice. */
function namesOption(
	line: SelectedLine,
	choice: ChoiceAmongVariants,
	option: VariantOption
): boolean {
	const { variants, groups } = line.selection;
	return (
		(variants?.has(option.variantNumber) ?? false) &&
		(choice.group === undefined || (groups?.has(choice.group) ?? false))
	);
}

/**
 * Whether a line of the current version goes on every tooltip: a line of no variant, of the current
 * version variant (the main variant of Morior Invictus, beside its options), or of every option of
 * a choice (Guiding Palm, « {variant:4,5,6} »).
 */
function goesOnEveryTooltip(line: SelectedLine, current: CurrentVersionAndChoices): boolean {
	const { variants } = line.selection;
	return (
		variants === undefined ||
		(current.versionVariantNumber !== undefined && variants.has(current.versionVariantNumber)) ||
		current.choices.some((choice) =>
			choice.options.every((option) => namesOption(line, choice, option))
		)
	);
}

/** The lines of the current version that go on every tooltip. */
function linesOnEveryTooltip(
	lines: SelectedLine[],
	current: CurrentVersionAndChoices
): SelectedLine[] {
	return lines.filter(
		(line) =>
			isOfTheCurrentVersion(line, current.versionNumber) && goesOnEveryTooltip(line, current)
	);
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
	const currentBase = linesOnEveryTooltip(block.bases, current).at(0);
	const base = currentBase ?? block.bases.at(-1);
	if (base === undefined) {
		throw new ShapeError(place, `a base the game data know in the block of « ${block.name} »`);
	}
	return { base: base.text, hasNoCurrentBase: currentBase === undefined };
}

/** The texts of the lines that go on the tooltip of one option of a choice. */
function textsOfOption(
	lines: SelectedLine[],
	current: CurrentVersionAndChoices,
	{ choice, option }: { choice: ChoiceAmongVariants; option: VariantOption }
): string[] {
	return lines
		.filter(
			(line) =>
				isOfTheCurrentVersion(line, current.versionNumber) &&
				!goesOnEveryTooltip(line, current) &&
				namesOption(line, choice, option)
		)
		.map((line) => line.text);
}

/**
 * The tooltip of a unique, from its block, and whether its base is the last written for want of
 * one of the current version (Voll's Protector until 1.0.0), which the script prints. A choice of one
 * option alone isn't shown as a choice: every line of that option is on the tooltip already.
 */
export function uniqueTooltip(
	block: UniqueBlock,
	place: string
): { tooltip: UniqueTooltip; hasNoCurrentBase: boolean } {
	const current = currentVersionAndChoices(block, place);
	const { base, hasNoCurrentBase } = tooltipBase(block, current, place);
	const tooltip: UniqueTooltip = {
		base,
		implicits: linesOnEveryTooltip(block.implicits, current).map((line) => line.text),
		explicits: linesOnEveryTooltip(block.explicits, current).map((line) => line.text)
	};
	const realChoices = current.choices.filter((choice) => choice.options.length > 1);
	if (realChoices.length > 0) {
		tooltip.choices = realChoices.map((choice): UniqueChoice => ({
			chosenCount: choice.chosenCount,
			options: choice.options.map((option): UniqueOption => ({
				name: option.name,
				implicits: textsOfOption(block.implicits, current, { choice, option }),
				explicits: textsOfOption(block.explicits, current, { choice, option })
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
	bases: DrawnItems,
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
