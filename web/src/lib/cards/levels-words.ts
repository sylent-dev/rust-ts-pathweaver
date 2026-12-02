// The levels of a gem in its card on hover (specs.md, Skills; levelsWords of js/gem-hover.js of
// the mock-up), the word « level » written out (the owner, 2026-11-20: « From 23 », 23 what?):
// since when it is held, and until when when it stops before the last level of a character, since
// a guide of leveling replaces its gems; the core says which (`HeldLevels` of
// crates/build-file/src/skill_rows.rs). The hints of the inventory will say theirs in the same
// words (6).

import type { ShownHeldLevels } from '#lib/core.ts';
import { t } from '#lib/i18n.ts';

/**
 * The levels of a gem in words at the level shown: « New at level 59 » where it comes, « From
 * level 23 » after the first level of a character, « From the start » from it; then where it
 * stops, before the last level only (« From level 15 to 64 », « New at level 59, until 70 »).
 */
export function levelsWords({ since, until }: ShownHeldLevels, level: number): string {
	switch (since.kind) {
		case 'comesAtLevel':
			return until === undefined
				? t('cards-new-at-level', { level })
				: t('cards-new-at-level-until', { level, last: until });
		case 'level':
			return until === undefined
				? t('cards-from-level', { first: since.level })
				: t('cards-from-level-to', { first: since.level, last: until });
		case 'theStart':
			return until === undefined
				? t('cards-from-the-start')
				: t('cards-from-the-start-until', { last: until });
	}
}
