// The skills and the supports of a build as the core shows them at a level, for the tests.

import type { ShownHeldLevels, MarkupText, ShownSkill, ShownSupport } from '#lib/core.ts';

/** Held from the start to the last level, as most gems of the tests. */
export const FROM_THE_START: ShownHeldLevels = { since: { kind: 'theStart' }, until: undefined };

/** Whether a gem of the tests is new at the level, and the note of its author, if any. */
interface ShownGemOptions {
	isNew?: boolean;
	note?: MarkupText;
}

/** A support of this id, held from the start, not new and without a note unless said. */
export function shownSupport(
	id: string,
	{ isNew = false, note }: ShownGemOptions = {}
): ShownSupport {
	return { id, held: FROM_THE_START, note, isNew };
}

/** A skill with these supports, held from the start, not new and without a note unless said. */
export function shownSkill(
	id: string,
	supports: ShownSupport[] = [],
	{ isNew = false, note }: ShownGemOptions = {}
): ShownSkill {
	return { id, held: FROM_THE_START, note, isNew, supports };
}
