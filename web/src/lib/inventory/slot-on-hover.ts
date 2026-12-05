// What the card of a hinted slot shows on hover, in the drawer of the Overview (SlotCard.svelte),
// and what a hinted slot does on hover, wherever it is: on the drawing, in the thumbnails of the
// bar and in the list of the slots the drawing has no place for.

import type { CardOnHover, ContentOfCard, CoveredByCard } from '#lib/cards/card-on-hover.svelte.ts';
import { besideColumn } from '#lib/cards/card-placement.ts';
import { carrierBox } from '#lib/cards/carrier-box.ts';
import type { ShownCellHint } from '#lib/core.ts';

/**
 * The card of a hinted slot: the hint its cell shows, the slot of that cell, the level it was
 * opened at, what lies under the card, its position.
 */
export interface SlotOnHover extends ContentOfCard {
	readonly hint: ShownCellHint;
	/** The slot of the cell, as the drawing places it (`Charm1` for a charm of `Trinket1`). */
	readonly slot: string;
	/** The level shown when it opened, which it says the same while it fades out. */
	readonly level: number;
	readonly over: CoveredByCard;
}

/** What the card of a slot says, without where it lies. */
export type HintOfSlot = Pick<SlotOnHover, 'hint' | 'slot' | 'level'>;

/** What a hinted slot does on hover. */
export interface SlotHover {
	/** Opens the card of its hint. */
	onpointerenter: (event: PointerEvent) => void;
	/** Closes it once the pointer had its moment to reach it; never after a tap. */
	onpointerleave: (event: PointerEvent) => void;
}

/**
 * The hover of a hinted slot: it opens `card` on its hint just left of the right column, over the
 * tree, see-through, centred on the slot (`specs.md`, Window layout), nothing while the column
 * isn't drawn; leaving it, the pointer has its moment to reach the card. A tap on a touch screen
 * opens it the same way, the browser sending the pointer onto the slot first, and leaves the slot
 * as it lifts: its card then stays until the drawer rolls back.
 */
export function slotHover(
	card: CardOnHover<SlotOnHover>,
	hintOfSlot: HintOfSlot,
	currentColumn: () => Element | undefined
): SlotHover {
	return {
		onpointerenter: (event) => {
			const slotBox = carrierBox(event);
			const columnBox = currentColumn()?.getBoundingClientRect();
			if (slotBox === undefined || columnBox === undefined) return;
			card.open({
				...hintOfSlot,
				over: 'tree',
				position: (size, window) => besideColumn(columnBox, slotBox, size, window)
			});
		},
		onpointerleave: (event) => {
			if (event.pointerType !== 'touch') card.closeSoon();
		}
	};
}
