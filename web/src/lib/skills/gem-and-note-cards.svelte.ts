// The cards on hover of the gems of a list of skills and of the notes of their authors, the same
// in the right column of the Overview and in the Skills tab (PinnedGemAndNoteCards.svelte draws
// them).

import { untrack } from 'svelte';
import { CardOnHover } from '#lib/cards/card-on-hover.svelte.ts';
import type { NoteOnHover } from '#lib/notes/note-on-hover.ts';
import type { GemOnHover } from './gem-on-hover.ts';

/** The card of a gem or of a note of a list of skills, one at a time. */
export class GemAndNoteCards {
	readonly card = new CardOnHover<GemOnHover | NoteOnHover>();

	/**
	 * Closes the card whenever `rows` gives other rows: what carried it may now be another gem,
	 * or gone, as when the level moves or the game data come. To call while a component is set
	 * up, which the effect lives as long as.
	 */
	closeWhenChanged(rows: () => unknown): void {
		$effect(() => {
			rows();
			untrack(() => this.card.close());
		});
	}
}
