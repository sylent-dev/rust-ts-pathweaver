// The card of the notes of the author on a line of what changes at a level (specs.md, The author's
// texts; js/note-hover.js of the mock-up): where its mark is on the line, and what the mark does
// on hover, the same in the window of « N changes » and in « New at N », each placing the card its
// own way.

import type { CardOnHover } from '#lib/cards/card-on-hover.svelte.ts';
import type { Box, CardPosition, Size } from '#lib/cards/card-placement.ts';
import type { NoteMarkHover, NoteOnHover } from '#lib/notes/note-on-hover.ts';
import type { ChangeLine } from './change-lines.ts';

/**
 * Where the mark of the notes of a line is: its sign, for a note set again; after its name, for
 * a gem that comes; none without notes (a note taken off a gem).
 */
export function noteMarkPlace(
	line: Pick<ChangeLine, 'sign' | 'authorNotes'>
): 'sign' | 'name' | undefined {
	if (line.authorNotes === undefined) return undefined;
	return line.sign === 'note' ? 'sign' : 'name';
}

/** Where the card of the notes of a list of lines lies, and over what. */
export interface LineNotesCardPlacing {
	/** What lies under the card: rows, which it hides, or the tree, which shows through it. */
	readonly over: NoteOnHover['over'];
	/**
	 * Its position, from the box of the mark, its size and that of the window; none while what it
	 * lies beside (the window of « N changes », the column) isn't drawn.
	 */
	readonly positionBeside: (mark: Box) => ((card: Size, window: Size) => CardPosition) | undefined;
}

/**
 * The hover of the mark of the notes of `line`: it opens `card` on them, where `placing` says,
 * naming the gem by the name of the line; leaving it, the pointer has its moment to reach the card.
 */
export function lineNoteMarkHover(
	card: CardOnHover<NoteOnHover>,
	line: Pick<ChangeLine, 'name' | 'authorNotes'>,
	placing: LineNotesCardPlacing
): NoteMarkHover {
	return {
		onpointerenter: (event) => {
			const mark = event.currentTarget;
			if (line.authorNotes === undefined || !(mark instanceof Element)) return;
			const position = placing.positionBeside(mark.getBoundingClientRect());
			if (position === undefined) return;
			card.open({
				carrierName: line.name,
				place: line.authorNotes.place,
				notes: line.authorNotes.notes,
				moreNotes: line.authorNotes.more,
				over: placing.over,
				position
			});
		},
		onpointerleave: () => card.closeSoon()
	};
}
