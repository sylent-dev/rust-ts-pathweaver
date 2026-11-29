// The flash of what is new at a level in the right column of the Overview (specs.md, Window
// layout; M3 of three, the owner, 2026-11-20): the title of « New at N » and the gems that come
// light up and come back, when the level changes; the column is beside the band, where the eye
// isn't, and nothing of it moves. None when the system asks for less motion.

import { asksForLessMotion } from '#lib/page/less-motion.svelte.ts';

/** How long a flash takes to come back, in milliseconds. */
const FLASH_MILLISECONDS = 400;

/**
 * Lights an element up as `lit` says, then brings it back to its style in 400 milliseconds,
 * slowing at the end; nothing when the system asks for less motion.
 */
export function flash(element: Element, lit: Keyframe): void {
	if (asksForLessMotion.current) {
		return;
	}
	element.animate([{ ...lit, offset: 0 }], { duration: FLASH_MILLISECONDS, easing: 'ease-out' });
}

/** The value of a token of the style where an element is, such as `--accent`. */
export function tokenAt(element: Element, name: string): string {
	return getComputedStyle(element).getPropertyValue(name).trim();
}

/**
 * A watch on the level a part of the column is drawn at, which tells whether it has moved since
 * it was last read: the first reading, the drawing of the column, isn't a move.
 */
export class LevelWatch {
	#levelBefore: number | undefined;

	/** Whether `level` differs from the level read before, none read before being no move. */
	hasMovedTo(level: number): boolean {
		const hasMoved = this.#levelBefore !== undefined && this.#levelBefore !== level;
		this.#levelBefore = level;
		return hasMoved;
	}
}
