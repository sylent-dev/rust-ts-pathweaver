// The cards on hover of the gems of a list of skills and of the notes of their authors, the same
// in the right column of the Overview and in the Skills tab (PinnedGemAndNoteCards.svelte draws
// them).

import { untrack } from 'svelte';
import { CardOnHover } from '#lib/cards/card-on-hover.svelte.ts';
import type { NoteOnHover } from '#lib/notes/note-on-hover.ts';
import type { GemOnHover } from './gem-on-hover.ts';

/**
 * The card of a gem and the card of a note of a list of skills, each opened and closed on its
 * own, as the mock-up (js/gem-hover.js, js/note-hover.js): the pointer that goes from the mark of
 * a note to its card, left of the right column, crosses the name of the skill, whose card opens
 * under that of the note without taking its place.
 */
export class GemAndNoteCards {
	readonly gem = new CardOnHover<GemOnHover>();
	readonly note = new CardOnHover<NoteOnHover>();

	/**
	 * Closes both cards whenever `rows` gives other rows: what carried them may now be another
	 * gem, or gone, as when the level moves or the game data come. To call while a component is
	 * set up, which the effect lives as long as.
	 */
	closeWhenChanged(rows: () => unknown): void {
		$effect(() => {
			rows();
			untrack(() => {
				this.gem.close();
				this.note.close();
			});
		});
	}
}
