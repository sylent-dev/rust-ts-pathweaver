// The cells of the inventory as the core gives them at a level, for the tests of the drawing.

import type { HintedItem, ShownCell } from '#lib/core.ts';

/** A cell of a slot holding an item, its hint there from the start, without a note. */
export function cellHolding(slot: string, item: HintedItem, column = 0): ShownCell {
	return {
		cell: { slot, column, row: 0 },
		shown: {
			onSlot: { slot, item },
			noteUnderItem: undefined,
			isNew: false,
			held: { since: { kind: 'theStart' }, until: undefined }
		},
		others: []
	};
}
