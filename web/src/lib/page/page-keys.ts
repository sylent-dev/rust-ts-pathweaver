// What a key pressed anywhere on the page asks for (see The level and Window layout in specs.md),
// decided without touching the page: the layout hears the keys (page-events.ts) and asks here.

import type { StepSide } from './open-builds.svelte.ts';

/** What a key asks of the page. */
export type PageCommand =
	{ kind: 'close-popup' } | { kind: 'close-stats' } | { kind: 'show-step'; side: StepSide };

/** What the page reads of a key pressed. */
export interface KeyPress {
	/** The key, as a keyboard event names it (`key`). */
	key: string;
	/** Whether Alt, Ctrl, Cmd or Shift is held with it. */
	isModified: boolean;
	/** Whether it was pressed in a field. */
	isInField: boolean;
	/** Whether a box covers the page (`coversPage`), which hides the level. */
	isUnderBox: boolean;
	/** Whether a window, a menu or a box is open over the page (popup.svelte.ts). */
	isPopupOpen: boolean;
}

/**
 * What a key asks of the page, nothing for most. Esc closes the window, the menu or the box open,
 * or with none open the panel of the stats of the passives, but in a field, whose Esc is its own
 * (the search in the tree empties its text). ← and → go to the marker before and after the
 * level, but in a field, where they move the caret, under a box over the page, which hides the
 * level, and with a key held, where they are a shortcut of the browser (Alt and ←: the page
 * before).
 */
export function commandOf(press: KeyPress): PageCommand | undefined {
	if (press.key === 'Escape') {
		if (press.isPopupOpen) {
			return { kind: 'close-popup' };
		}
		return press.isInField ? undefined : { kind: 'close-stats' };
	}
	if (press.isModified || press.isInField || press.isUnderBox) {
		return undefined;
	}
	switch (press.key) {
		case 'ArrowLeft':
			return { kind: 'show-step', side: 'previous' };
		case 'ArrowRight':
			return { kind: 'show-step', side: 'next' };
		default:
			return undefined;
	}
}
