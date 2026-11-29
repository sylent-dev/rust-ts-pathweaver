// What the card of a note of the author shows on hover (NoteCard.svelte): wherever its mark is,
// the rows of the skills now, the lines of « New at N » and of the window of « N changes » next.

import type { ContentOfCard } from '#lib/cards/card-on-hover.svelte.ts';
import type { MarkupText } from '#lib/core.ts';

/**
 * The card of a note: the name of what carries it and where that is, the note, what lies under
 * the card, its position.
 */
export interface NoteOnHover extends ContentOfCard {
	/** The name of what carries the note, such as a gem. */
	readonly carrierName: string;
	/** Where what carries it is, such as the skill of a support; none without one. */
	readonly place: string | undefined;
	readonly note: MarkupText;
	readonly over: 'rows' | 'tree';
}
