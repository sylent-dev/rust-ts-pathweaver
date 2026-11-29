// What the card of a note of the author shows on hover (NoteCard.svelte), wherever its mark is:
// the rows of the skills, the lines of « New at N » and of the window of « N changes ».

import type { ContentOfCard } from '#lib/cards/card-on-hover.svelte.ts';
import type { MarkupText } from '#lib/core.ts';

/**
 * The card of a note: the name of what carries it and where that is, its notes, what lies under
 * the card, its position.
 */
export interface NoteOnHover extends ContentOfCard {
	/** The name of what carries the note, such as a gem. */
	readonly carrierName: string;
	/** Where what carries it is, such as the skill of a support; none without one. */
	readonly place: string | undefined;
	/** At least one, in the order of the file: several when entries set a gem with different notes. */
	readonly notes: readonly MarkupText[];
	/** How many notes come after them, which the core didn't send. */
	readonly moreNotes: number;
	readonly over: 'rows' | 'tree';
}

/** What the mark of a note does on hover (NoteMark.svelte). */
export interface NoteMarkHover {
	/** Opens the card of the note. */
	onpointerenter: (event: PointerEvent) => void;
	/** Closes it once the pointer had its moment to reach it. */
	onpointerleave: () => void;
}
