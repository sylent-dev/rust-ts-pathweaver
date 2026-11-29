// What the card of a gem shows on hover, in the right column of the Overview and in the Skills
// tab (GemCard.svelte, placed by cards/card-placement.ts).

import type { ContentOfCard } from '#lib/cards/card-on-hover.svelte.ts';
import type { Box } from '#lib/cards/card-placement.ts';
import type { GemOfRow } from './skill-rows.ts';

/**
 * The card of a gem: the gem, where the file lists it, the level it was opened at, what lies
 * under the card, its position.
 */
export interface GemOnHover extends ContentOfCard {
	readonly gem: GemOfRow;
	readonly listedAs: 'skill' | 'support';
	/** The level shown when it opened, which it says the same while it fades out. */
	readonly level: number;
	readonly over: 'rows' | 'tree';
}

/**
 * The boxes of what carries a card, the element the pointer event is heard on (a badge, a mark,
 * a name), and of the row it is in, the nearest element of this selector; none when the event
 * comes from no element.
 */
export function carrierAndRowBoxes(
	event: PointerEvent,
	rowSelector: string
): { carrier: Box; row: Box } | undefined {
	const carrier = event.currentTarget;
	if (!(carrier instanceof Element)) return undefined;
	const row = carrier.closest(rowSelector) ?? carrier;
	return { carrier: carrier.getBoundingClientRect(), row: row.getBoundingClientRect() };
}
