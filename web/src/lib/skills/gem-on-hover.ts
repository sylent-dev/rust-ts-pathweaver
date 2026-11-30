// What the card of a gem and the card of its note show on hover, in the right column of the
// Overview and in the Skills tab (GemCard.svelte, NoteCard.svelte, placed by
// cards/card-placement.ts).

import type { ContentOfCard, CoveredByCard } from '#lib/cards/card-on-hover.svelte.ts';
import type { NotesOfCarrier } from '#lib/notes/note-on-hover.ts';
import type { GemOfRow } from './skill-rows.ts';

/** Where the file lists a gem: as a skill, or among the supports of one. */
export type GemListing = 'skill' | 'support';

/**
 * The card of a gem: the gem, where the file lists it, the level it was opened at, what lies
 * under the card, its position.
 */
export interface GemOnHover extends ContentOfCard {
	readonly gem: GemOfRow;
	readonly listedAs: GemListing;
	/** The level shown when it opened, which it says the same while it fades out. */
	readonly level: number;
	readonly over: CoveredByCard;
}

/** The note of a gem as its card says it, `place` the skill of a support; none without a note. */
export function notesOfGem(
	gem: Pick<GemOfRow, 'name' | 'note'>,
	place?: string
): NotesOfCarrier | undefined {
	return gem.note && { carrierName: gem.name, place, notes: [gem.note], moreNotes: 0 };
}
