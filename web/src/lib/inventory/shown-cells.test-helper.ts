// The cells of the inventory as the core gives them at a level, and what a slot does, for the tests
// of the drawing.

import type { HintedItem, ShownCell } from '#lib/core.ts';
import type { SlotAction } from './slot-action.ts';

/** A cell of a slot holding an item, its hint there from the start, without a note. */
export function cellHolding(slot: string, item: HintedItem, column = 0): ShownCell {
	return {
		cell: { slot, column, row: 0 },
		shown: {
			onSlot: { slot, item },
			noteUnderItem: undefined,
			held: { since: { kind: 'theStart' }, until: undefined }
		},
		others: []
	};
}

/** What a hinted slot does where nothing is heard of it: a card on hover that never opens. */
export const CARD_NEVER_OPENED: SlotAction = {
	kind: 'card',
	hoverOf: () => ({ onpointerenter: () => {}, onpointerleave: () => {} })
};
