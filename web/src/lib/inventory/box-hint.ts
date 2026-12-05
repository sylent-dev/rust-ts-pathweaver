// The hint the box of the Inventory tab shows (specs.md, Window layout: the Inventory tab): one a
// slot holds at the level, drawn or listed under the drawing, or one of the hints upcoming; the one
// chosen, else the one new at the level.

import type {
	InventoryCell,
	ShownCell,
	ShownCellHint,
	ShownUpcomingHint,
	SlotHint
} from '#lib/core.ts';
import { type HintChoice, isSameHintOnSlot, isSameUpcoming } from '#lib/page/chosen-hint.svelte.ts';
import { isSameCell } from './inventory-cells.ts';

/** A hint on its cell, as the box of the Inventory tab shows it. */
export interface HintOnCell {
	readonly cell: InventoryCell;
	readonly hint: ShownCellHint;
}

/** A hint the box may show: one a slot holds at the level, or one upcoming. */
type HintFound =
	| (HintOnCell & { readonly kind: 'atLevel' })
	| (HintOnCell & { readonly kind: 'upcoming'; readonly level: number });

/**
 * The hint the box shows: one a slot holds at the level, whose edge is then in the accent, or one upcoming,
 * whose tile is then marked; `isChosen`, whether it is the one chosen, not the one shown at first
 * (only a slot chosen flashes).
 */
export type BoxHint = HintFound & { readonly isChosen: boolean };

/**
 * The hint shown: the one chosen, while the level and the weapon set show it; else the hint shown
 * at first. `cellsOfTheSet`, the cells of the weapon set shown, those the drawing has no place for
 * among them.
 */
export function hintOfTheBox(
	cellsOfTheSet: readonly ShownCell[],
	upcomingHints: readonly ShownUpcomingHint[],
	choice: HintChoice | undefined
): BoxHint | undefined {
	const chosen = choice && hintChosen(cellsOfTheSet, upcomingHints, choice);
	if (chosen !== undefined) {
		return { ...chosen, isChosen: true };
	}
	const atFirst = boxHintAtFirst(cellsOfTheSet, upcomingHints);
	return atFirst && { ...atFirst, isChosen: false };
}

/** Whether the box shows this hint upcoming, its tile then marked. */
export function isShownUpcoming(shown: BoxHint | undefined, upcoming: ShownUpcomingHint): boolean {
	return (
		shown?.kind === 'upcoming' &&
		isSameUpcoming(
			{ hint: shown.hint.onSlot, level: shown.level },
			{ hint: upcoming.hint.onSlot, level: upcoming.level }
		)
	);
}

/**
 * The hint chosen, none when the level or the weapon set doesn't show it: a slot by the hint it
 * draws; a hint upcoming, and once its level has come, the hint its slot draws; the hint of a line
 * of the changes where a slot draws it, else what its slot draws now (a hint gone): for a slot of
 * two cells, the first of them the core gives (a mana flask gone, the life flask).
 */
function hintChosen(
	cellsOfTheSet: readonly ShownCell[],
	upcomingHints: readonly ShownUpcomingHint[],
	choice: HintChoice
): HintFound | undefined {
	switch (choice.kind) {
		case 'slot':
			return heldOn(cellsOfTheSet, choice.cell);
		case 'upcoming': {
			const upcoming = upcomingHints.find(({ hint, level }) =>
				isSameUpcoming(choice, { hint: hint.onSlot, level })
			);
			return upcoming ? { kind: 'upcoming', ...upcoming } : heldWith(cellsOfTheSet, choice.hint);
		}
		case 'change': {
			const heldOnItsSlot = cellsOfTheSet.find(
				({ shown }) => shown.onSlot.slot === choice.hint.slot
			);
			return heldWith(cellsOfTheSet, choice.hint) ?? (heldOnItsSlot && foundAtLevel(heldOnItsSlot));
		}
	}
}

/**
 * The hint shown at first: of the cells of the weapon set shown, the first new at the level, else
 * the first; without one, the first of the hints upcoming; none in a build without either.
 */
function boxHintAtFirst(
	cellsOfTheSet: readonly ShownCell[],
	upcomingHints: readonly ShownUpcomingHint[]
): HintFound | undefined {
	const heldCell =
		cellsOfTheSet.find(({ shown }) => shown.held.since.kind === 'comesAtLevel') ?? cellsOfTheSet[0];
	if (heldCell !== undefined) {
		return foundAtLevel(heldCell);
	}
	const upcoming = upcomingHints[0];
	return upcoming && { kind: 'upcoming', ...upcoming };
}

/** The hint a slot holds on a cell, none on a cell without one. */
function heldOn(cellsOfTheSet: readonly ShownCell[], cell: InventoryCell): HintFound | undefined {
	const heldCell = cellsOfTheSet.find((shownCell) => isSameCell(shownCell.cell, cell));
	return heldCell && foundAtLevel(heldCell);
}

/** The slot that holds this hint of the file, none when no slot holds it at the level. */
function heldWith(cellsOfTheSet: readonly ShownCell[], hint: SlotHint): HintFound | undefined {
	const heldCell = cellsOfTheSet.find(({ shown }) => isSameHintOnSlot(shown.onSlot, hint));
	return heldCell && foundAtLevel(heldCell);
}

/** The hint a cell of the weapon set shown holds at the level. */
function foundAtLevel({ cell, shown }: ShownCell): HintFound {
	return { kind: 'atLevel', cell, hint: shown };
}
