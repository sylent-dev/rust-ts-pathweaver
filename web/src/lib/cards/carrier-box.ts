// The boxes of what carries a card on hover, measured on the page when the pointer reaches it.

import type { Box } from './card-placement.ts';

/**
 * The box of what carries a card, the element the pointer event is heard on (a badge, a mark, a
 * name); none when the event comes from no element.
 */
export function carrierBox(event: PointerEvent): Box | undefined {
	const carrier = event.currentTarget;
	return carrier instanceof Element ? carrier.getBoundingClientRect() : undefined;
}

/**
 * The boxes of what carries a card and of the row it is in, the nearest element of this selector
 * (the carrier itself outside one); none when the event comes from no element.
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
