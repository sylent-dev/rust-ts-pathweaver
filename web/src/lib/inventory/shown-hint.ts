// The hint the box of the Inventory tab shows (specs.md, Window layout: the Inventory tab): one of
// the slots drawn at the level, or one of the hints upcoming.

import type { InventoryCell, ShownCell, ShownCellHint, ShownUpcomingHint } from '#lib/core.ts';

/** A hint on its cell, as the box of the Inventory tab shows it. */
export interface HintOnCell {
	readonly cell: InventoryCell;
	readonly hint: ShownCellHint;
}

/**
 * The hint shown at first: of the cells drawn with the weapon set, the first new at the level, else
 * the first; without one, the first of the hints upcoming; none in a build without either.
 */
export function hintShownAtFirst(
	drawnCells: readonly ShownCell[],
	upcomingHints: readonly ShownUpcomingHint[]
): HintOnCell | undefined {
	const drawn = drawnCells.find(({ shown }) => shown.isNew) ?? drawnCells[0];
	if (drawn !== undefined) {
		return { cell: drawn.cell, hint: drawn.shown };
	}
	return upcomingHints[0];
}
