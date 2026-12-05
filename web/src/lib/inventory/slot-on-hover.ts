// What the card of a hinted slot shows on hover, in the drawer of the Overview (SlotCard.svelte).

import type { ContentOfCard, CoveredByCard } from '#lib/cards/card-on-hover.svelte.ts';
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
