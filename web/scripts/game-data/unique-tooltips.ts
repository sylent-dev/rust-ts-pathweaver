// What the tooltip of a unique says in the game (docs/game-data.md): its base, its implicits and
// its stats at the current version of the game, chosen among the lines of its block of Path of
// Building (unique-blocks.ts), as Path of Building shows it when nothing is chosen: the last of its
// `Version:` lines and the last of its `Variant:` lines.

import type { Items, UniqueTooltip, Uniques } from '#lib/game-data/format.ts';
import { ShapeError } from './json-shape.ts';
import type { SelectedLine, UniqueBlock } from './unique-blocks.ts';

/** The variant and the version of a block the tooltip shows, each absent when it has none. */
interface CurrentChoice {
	variant?: number;
	version?: number;
}

/** The last variant and the last version of a block, the current ones of the game. */
function currentChoice(block: UniqueBlock): CurrentChoice {
	return {
		variant: block.variants.length === 0 ? undefined : block.variants.length,
		version: block.versions.length === 0 ? undefined : block.versions.length
	};
}

/** Whether a line belongs to the variant and the version chosen; a list absent is every one. */
function belongsTo(line: SelectedLine, choice: CurrentChoice): boolean {
	const { variants, versions } = line.selection;
	const inVariant =
		variants === undefined || (choice.variant !== undefined && variants.has(choice.variant));
	const inVersion =
		versions === undefined || (choice.version !== undefined && versions.has(choice.version));
	return inVariant && inVersion;
}

/**
 * The base of the tooltip: the one of the variant and version chosen, or, when none is written for
 * them, the last (Voll's Protector, whose current base Path of Building writes for its second
 * variant of three alone, at its commit read).
 */
function tooltipBase(block: UniqueBlock, choice: CurrentChoice, place: string): string {
	const base = block.bases.find((line) => belongsTo(line, choice)) ?? block.bases.at(-1);
	if (base === undefined) {
		throw new ShapeError(place, `a base the game data know in the block of « ${block.name} »`);
	}
	return base.text;
}

/** The texts of the lines of the variant and version chosen. */
function textsOf(lines: SelectedLine[], choice: CurrentChoice): string[] {
	return lines.filter((line) => belongsTo(line, choice)).map((line) => line.text);
}

/** The tooltip of a unique, from its block. */
export function uniqueTooltip(block: UniqueBlock, place: string): UniqueTooltip {
	const choice = currentChoice(block);
	return {
		base: tooltipBase(block, choice, place),
		implicits: textsOf(block.implicits, choice),
		explicits: textsOf(block.explicits, choice)
	};
}

/**
 * The uniques with their tooltips from the blocks of Path of Building, each kind that of its base
 * (« One Hand Mace » where RePoE says « Mace »); a unique without a block keeps its kind and has no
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
			const kind = Object.hasOwn(bases, tooltip.base) ? bases[tooltip.base]?.kind : undefined;
			return [name, { ...unique, kind: kind ?? unique.kind, tooltip }];
		})
	);
}
