// The levels of a gem in its card on hover (specs.md, Skills; levelsWords of js/gem-hover.js of
// the mock-up), the word « level » written out (the owner, 2026-11-20: « From 23 », 23 what?):
// where it comes, and where it stops when before the last level of a character, since a guide of
// leveling replaces its gems. The hints of the inventory will say theirs in the same words (6).

import type { FirstAndLastLevels } from '#lib/core.ts';
import { t } from '#lib/i18n.ts';

/** What carries levels in a card: those it applies at, and whether it comes at the level shown. */
export interface LevelsOfCard {
	readonly levels: FirstAndLastLevels;
	/** Whether it comes at the level shown, alone or with its skill. */
	readonly comesAtLevel: boolean;
}

/**
 * Its levels in words at the level shown: « New at level 59 » where it comes, « From level 23 »
 * after the first level of a character, « From the start » from it; then where it stops, before
 * the last level only (« From level 15 to 64 », « New at level 59, until 70 »).
 */
export function levelsWords(
	{ levels, comesAtLevel }: LevelsOfCard,
	level: number,
	characterLevels: FirstAndLastLevels
): string {
	const { first, last } = levels;
	const isToTheEnd = last >= characterLevels.last;
	if (comesAtLevel) {
		return isToTheEnd
			? t('cards-new-at-level', { level })
			: t('cards-new-at-level-until', { level, last });
	}
	if (first > characterLevels.first) {
		return isToTheEnd
			? t('cards-from-level', { first })
			: t('cards-from-level-to', { first, last });
	}
	return isToTheEnd ? t('cards-from-the-start') : t('cards-from-the-start-until', { last });
}
