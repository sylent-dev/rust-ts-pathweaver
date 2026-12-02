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

/**
 * A variant that is a version of the game: « Pre 0.4.0 » (typed « Pre 0.2.0F » or « Pre 0.4.0. »
 * at times), « 0.5.0 », « Current ».
 */
const VERSION_VARIANT = /^(Pre \d\S*|\d+(\.\d+)+|Current)$/;

/** An option of an older version of the game: « Fire (Pre 0.2.1 ) ». */
const OUTDATED_OPTION = /\(Pre [^)]*\)$/;

/** What a variant of a block is. */
type VariantKind = 'version' | 'outdatedOption' | 'option';

/** What a variant is, from its name. */
export function variantKind(name: string): VariantKind {
	if (VERSION_VARIANT.test(name)) {
		return 'version';
	}
	return OUTDATED_OPTION.test(name) ? 'outdatedOption' : 'option';
}

/** The options of one choice, by their place among the variants, and how many are taken. */
interface ChoiceAmongVariants {
	variants: number[];
	chosenCount: number;
}

/** What the tooltip shows of a block: its current version and variant, and its choices. */
interface CurrentVersionAndChoices {
	/** The last `Version:`; absent without one. */
	version?: number;
	/** The last variant that is a version and not an older one (« Current »); absent without one. */
	versionVariant?: number;
	choices: ChoiceAmongVariants[];
}

/** The groups of the variants of a block, from the lines that name both (`{variant:3}{group:1}`). */
function groupsOfVariants(block: UniqueBlock): Map<number, number> {
	const groups = new Map<number, number>();
	for (const line of [...block.bases, ...block.implicits, ...block.explicits]) {
		const [group] = line.selection.groups ?? [];
		for (const variant of group === undefined ? [] : (line.selection.variants ?? [])) {
			groups.set(variant, group);
		}
	}
	return groups;
}

/**
 * The choices of a block: its options of today, one choice per group when its lines name groups,
 * each taking one; else one choice taking one, beside the variant of a version, and one more for
 * each `Has Alt Variant` (Mageblood: four of fourteen; Morior Invictus, whose main variant, its last,
 * is its current version: three).
 */
function choicesOf(
	block: UniqueBlock,
	versionVariant: number | undefined,
	place: string
): ChoiceAmongVariants[] {
	const options = block.variants.flatMap((name, index) =>
		variantKind(name) === 'option' ? [index + 1] : []
	);
	if (options.length === 0) {
		return [];
	}
	const groups = groupsOfVariants(block);
	if (groups.size > 0) {
		const byGroup = Map.groupBy(options, (variant) => groups.get(variant) ?? 0);
		return [...byGroup.entries()]
			.sort(([first], [second]) => first - second)
			.map(([, variants]) => ({ variants, chosenCount: 1 }));
	}
	const chosenCount = block.altVariantCount + (versionVariant === undefined ? 1 : 0);
	if (chosenCount === 0) {
		throw new ShapeError(place, `a number of options to choose among ${block.variants.join(', ')}`);
	}
	return [{ variants: options, chosenCount }];
}

/** The current version, variant and choices of a block. */
function currentVersionAndChoices(block: UniqueBlock, place: string): CurrentVersionAndChoices {
	const versionVariants = block.variants.flatMap((name, index) =>
		variantKind(name) === 'version' && !name.startsWith('Pre ') ? [index + 1] : []
	);
	const versionVariant = versionVariants.at(-1);
	return {
		version: block.versions.length === 0 ? undefined : block.versions.length,
		versionVariant,
		choices: choicesOf(block, versionVariant, place)
	};
}

/** Which tooltips a line goes on: every one, none (an older version), or those of some options. */
type LineScope =
	{ kind: 'everywhere' } | { kind: 'nowhere' } | { kind: 'options'; variants: number[] };

/**
 * Where a line goes: a line of an older version nowhere; a line of no variant, of the current
 * version variant, or of every option of its choice (Guiding Palm, « {variant:4,5,6} ») everywhere;
 * else on each option of today it names.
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
		const named = choice.variants.filter((variant) => variants.has(variant));
		if (named.length === choice.variants.length) {
			return { kind: 'everywhere' };
		}
		if (named.length > 0) {
			return { kind: 'options', variants: named };
		}
	}
	return { kind: 'nowhere' };
}

/**
 * The base of the tooltip: the one of every tooltip, or, when none is written for the current
 * version (Voll's Protector, whose current base Path of Building writes for its second variant of
 * three alone, at its commit read), the last.
 */
function tooltipBase(block: UniqueBlock, current: CurrentVersionAndChoices, place: string): string {
	const base =
		block.bases.find((line) => lineScope(line, current).kind === 'everywhere') ??
		block.bases.at(-1);
	if (base === undefined) {
		throw new ShapeError(place, `a base the game data know in the block of « ${block.name} »`);
	}
	return base.text;
}

/** The texts of the lines that go everywhere, or on one option. */
function textsOn(
	lines: SelectedLine[],
	current: CurrentVersionAndChoices,
	option?: number
): string[] {
	return lines
		.filter((line) => {
			const scope = lineScope(line, current);
			return option === undefined
				? scope.kind === 'everywhere'
				: scope.kind === 'options' && scope.variants.includes(option);
		})
		.map((line) => line.text);
}

/** The tooltip of a unique, from its block. */
export function uniqueTooltip(block: UniqueBlock, place: string): UniqueTooltip {
	const current = currentVersionAndChoices(block, place);
	const tooltip: UniqueTooltip = {
		base: tooltipBase(block, current, place),
		implicits: textsOn(block.implicits, current),
		explicits: textsOn(block.explicits, current)
	};
	if (current.choices.length > 0) {
		tooltip.choices = current.choices.map(({ variants, chosenCount }): UniqueChoice => ({
			chosenCount,
			options: variants.map((variant): UniqueOption => ({
				name: block.variants[variant - 1] ?? '',
				implicits: textsOn(block.implicits, current, variant),
				explicits: textsOn(block.explicits, current, variant)
			}))
		}));
	}
	return tooltip;
}

/**
 * The uniques with their tooltips from the blocks of Path of Building, each item class that of its
 * base (« One Hand Mace » where RePoE says « Mace »); a unique without a block keeps the item class of RePoE and has no
 * tooltip (the new ones of a version, for about ten days, and those it builds by code). The blocks
 * of the uniques the website doesn't keep (the jewels) are left out; a unique written twice keeps
 * its first block.
 */
export function withTooltips(
	uniques: Uniques,
	blocks: readonly UniqueBlock[],
	bases: Items,
	place: string
): Uniques {
	const tooltips = new Map<string, UniqueTooltip>();
	for (const block of blocks) {
		if (Object.hasOwn(uniques, block.name) && !tooltips.has(block.name)) {
			tooltips.set(block.name, uniqueTooltip(block, `${place} (${block.name})`));
		}
	}
	return Object.fromEntries(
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
}
