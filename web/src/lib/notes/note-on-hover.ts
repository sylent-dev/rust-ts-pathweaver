// What the card of a note of the author shows on hover (NoteCard.svelte), and what the mark of the
// note does, wherever it is: the rows of the skills, the cards of the Skills tab, the lines of
// « New at N » and of the window of « N changes », each placing the card its own way.

import type { CardOnHover, ContentOfCard } from '#lib/cards/card-on-hover.svelte.ts';
import { besideColumn, type Box, type CardPosition, type Size } from '#lib/cards/card-placement.ts';
import { carrierBox } from '#lib/cards/carrier-box.ts';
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

/** What the card of a note says, without where it lies. */
export type NotesOfCarrier = Pick<NoteOnHover, 'carrierName' | 'place' | 'notes' | 'moreNotes'>;

/** Where the card of a note lies, and over what. */
export interface NoteCardPlacing {
	/** What lies under the card: rows, which it hides, or the tree, which shows through it. */
	readonly over: NoteOnHover['over'];
	/**
	 * Its position, from the box of the mark, its size and that of the window; none while what it
	 * lies beside (the window of « N changes », the column) isn't drawn.
	 */
	readonly positionBeside: (mark: Box) => ((card: Size, window: Size) => CardPosition) | undefined;
}

/**
 * The hover of the mark of `notes`: it opens `card` on them, where `placing` says, nothing without
 * notes; leaving it, the pointer has its moment to reach the card.
 */
export function noteMarkHover(
	card: CardOnHover<NoteOnHover>,
	notes: NotesOfCarrier | undefined,
	placing: NoteCardPlacing
): NoteMarkHover {
	return {
		onpointerenter: (event) => {
			if (notes === undefined) return;
			const mark = carrierBox(event);
			const position = mark && placing.positionBeside(mark);
			if (position === undefined) return;
			card.open({ ...notes, over: placing.over, position });
		},
		onpointerleave: () => card.closeSoon()
	};
}

/**
 * The card of a note of the right column of the Overview: just left of the column, over the tree,
 * see-through, centred on its mark; none while the column isn't drawn.
 */
export function noteCardBesideColumn(currentColumn: () => Element | undefined): NoteCardPlacing {
	return {
		over: 'tree',
		positionBeside: (mark) => {
			const columnBox = currentColumn()?.getBoundingClientRect();
			return columnBox && ((card, window) => besideColumn(columnBox, mark, card, window));
		}
	};
}
