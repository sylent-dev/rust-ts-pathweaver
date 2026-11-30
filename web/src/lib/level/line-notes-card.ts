// The card of the notes of the author on a line of what changes at a level (specs.md, The author's
// texts; js/note-hover.js of the mock-up): where its mark is on the line, and the notes its mark
// opens on hover (notes/note-on-hover.ts), the same in the window of « N changes » and in « New at
// N », each placing the card its own way.

import type { CardOnHover } from '#lib/cards/card-on-hover.svelte.ts';
import {
	type NoteCardPlacing,
	type NoteMarkHover,
	noteMarkHover,
	type NoteOnHover
} from '#lib/notes/note-on-hover.ts';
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

/**
 * The hover of the mark of the notes of `line`: it opens `card` on them, where `placing` says,
 * naming the gem by the name of the line.
 */
export function lineNoteMarkHover(
	card: CardOnHover<NoteOnHover>,
	line: Pick<ChangeLine, 'name' | 'authorNotes'>,
	placing: NoteCardPlacing
): NoteMarkHover {
	const notes = line.authorNotes && {
		carrierName: line.name,
		place: line.authorNotes.place,
		notes: line.authorNotes.notes,
		moreNotes: line.authorNotes.more
	};
	return noteMarkHover(card, notes, placing);
}
