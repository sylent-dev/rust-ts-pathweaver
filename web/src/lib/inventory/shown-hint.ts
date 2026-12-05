// The hint the box of the Inventory tab shows (specs.md, Window layout: the Inventory tab): one of
// the slots drawn at the level, or one of the hints upcoming; the one chosen, else the one new at
// the level.

import type { InventoryCell, ShownCell, ShownCellHint, ShownUpcomingHint } from '#lib/core.ts';
import { type HintChoice, isSameHintOnSlot } from '#lib/page/chosen-hint.svelte.ts';
import { isSameCell } from './inventory-layout.ts';

/** A hint on its cell, as the box of the Inventory tab shows it. */
export interface HintOnCell {
	readonly cell: InventoryCell;
	readonly hint: ShownCellHint;
}

/**
 * The hint the box shows: one a slot draws, whose edge is then in the accent, or one upcoming,
 * whose tile is then marked.
 */
export type HintShown =
	| (HintOnCell & { readonly kind: 'drawn' })
	| (HintOnCell & { readonly kind: 'upcoming'; readonly level: number });

/**
 * The hint shown: the one chosen, while the level and the weapon set show it; else the hint shown
 * at first.
 */
export function hintShown(
	drawnCells: readonly ShownCell[],
	upcomingHints: readonly ShownUpcomingHint[],
	choice: HintChoice | undefined
): HintShown | undefined {
	return (
		(choice && hintChosen(drawnCells, upcomingHints, choice)) ??
		hintShownAtFirst(drawnCells, upcomingHints)
	);
}

/**
 * The hint chosen, none when the level or the weapon set doesn't show it: a slot by the hint it
 * draws; a hint upcoming, and once its level has come, the hint its slot draws; the hint of a line
 * of the changes where a slot draws it, else what its slot draws now (a hint gone).
 */
function hintChosen(
	drawnCells: readonly ShownCell[],
	upcomingHints: readonly ShownUpcomingHint[],
	choice: HintChoice
): HintShown | undefined {
	switch (choice.kind) {
		case 'slot':
			return drawnOn(drawnCells, choice.cell);
		case 'upcoming': {
			const upcoming = upcomingHints.find(
				({ cell, level }) => isSameCell(cell, choice.cell) && level === choice.level
			);
			return upcoming ? { kind: 'upcoming', ...upcoming } : drawnOn(drawnCells, choice.cell);
		}
		case 'change': {
			const drawn =
				drawnCells.find(({ shown }) => isSameHintOnSlot(shown.onSlot, choice.hint)) ??
				drawnCells.find(({ shown }) => shown.onSlot.slot === choice.hint.slot);
			return drawn && { kind: 'drawn', cell: drawn.cell, hint: drawn.shown };
		}
	}
}

/**
 * The hint shown at first: of the cells drawn with the weapon set, the first new at the level, else
 * the first; without one, the first of the hints upcoming; none in a build without either.
 */
function hintShownAtFirst(
	drawnCells: readonly ShownCell[],
	upcomingHints: readonly ShownUpcomingHint[]
): HintShown | undefined {
	const drawn = drawnCells.find(({ shown }) => shown.isNew) ?? drawnCells[0];
	if (drawn !== undefined) {
		return { kind: 'drawn', cell: drawn.cell, hint: drawn.shown };
	}
	const upcoming = upcomingHints[0];
	return upcoming && { kind: 'upcoming', ...upcoming };
}

/** The hint a slot draws on a cell, none on a cell without one. */
function drawnOn(drawnCells: readonly ShownCell[], cell: InventoryCell): HintShown | undefined {
	const drawn = drawnCells.find((shownCell) => isSameCell(shownCell.cell, cell));
	return drawn && { kind: 'drawn', cell: drawn.cell, hint: drawn.shown };
}
