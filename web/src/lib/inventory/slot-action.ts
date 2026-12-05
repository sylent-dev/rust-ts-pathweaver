// What a hinted slot does where the inventory is drawn (specs.md, Window layout): in the drawer of
// the Overview it opens the card of its hint on hover; in the Inventory tab, a click chooses its
// hint, which the box beside it shows, and no card opens.

import type { ShownCell } from '#lib/core.ts';
import type { SlotChoice } from './slot-choice.ts';
import type { SlotHover } from './slot-on-hover.ts';

/** What a hinted slot does: opens the card of its hint on hover, or chooses its hint by a click. */
export type SlotAction =
	| { readonly kind: 'card'; readonly hoverOf: (hintedCell: ShownCell) => SlotHover }
	| { readonly kind: 'choice'; readonly choice: SlotChoice };

/** What a hinted slot does on hover: none where it chooses its hint. */
export function hoverOfSlots(
	action: SlotAction
): ((hintedCell: ShownCell) => SlotHover) | undefined {
	return action.kind === 'card' ? action.hoverOf : undefined;
}

/** What a click on a hinted slot does: none where it opens a card. */
export function choiceOfSlots(action: SlotAction): SlotChoice | undefined {
	return action.kind === 'choice' ? action.choice : undefined;
}

/**
 * Whether a grey note says what it is in its tooltip: where no card opens on hover to say it, in
 * the Inventory tab.
 */
export function explainsTheNote(action: SlotAction): boolean {
	return action.kind === 'choice';
}
