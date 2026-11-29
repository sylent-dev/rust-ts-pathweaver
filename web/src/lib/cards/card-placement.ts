// Where a card on hover lies (specs.md, Skills and Window layout; showGemHover and showGemBeside of
// js/gem-hover.js of the mock-up, 2j2, 2k), fixed on the page, never following the pointer (the
// owner, 2026-11-20), always inside the window: the rules apart from the page, which measures the
// boxes and the card and hands them over.

/** A box on the page, in pixels from the top left of the window. */
export type Box = Pick<DOMRectReadOnly, 'left' | 'top' | 'right' | 'bottom'>;

/** The size of a card, or of the window, in pixels. */
export interface Size {
	readonly width: number;
	readonly height: number;
}

/** Where the top left corner of a card lies, in pixels from the top left of the window. */
export interface CardPlace {
	readonly left: number;
	readonly top: number;
}

/** The room a card keeps from the edges of the window. */
const WINDOW_MARGIN_PIXELS = 8;
/** How far above (or under) the row of a support its card lies. */
const ROW_GAP_PIXELS = 6;
/** How far left (or right) of the right column the card of a skill lies. */
const COLUMN_GAP_PIXELS = 8;
/** How far right (or left) of a gem of the Skills tab its card lies. */
const GEM_GAP_PIXELS = 12;

/** The value between its bounds, the lower one first when they cross (a window too small). */
function within(value: number, lowest: number, highest: number): number {
	return Math.max(lowest, Math.min(highest, value));
}

/** The top of a card centred on a box, inside the window. */
function centredOn(box: Box, card: Size, window: Size): number {
	const middle = (box.top + box.bottom) / 2;
	return within(
		middle - card.height / 2,
		WINDOW_MARGIN_PIXELS,
		window.height - card.height - WINDOW_MARGIN_PIXELS
	);
}

/**
 * The card of a support of the right column: just above its row, where the eye is, its right edge
 * on the mark, so that the pointer goes from one support to the next without crossing it; under
 * the row when there is no room above.
 */
export function aboveSupport(mark: Box, row: Box, card: Size, window: Size): CardPlace {
	const above = row.top - card.height - ROW_GAP_PIXELS;
	return {
		left: within(
			mark.right - card.width,
			WINDOW_MARGIN_PIXELS,
			window.width - card.width - WINDOW_MARGIN_PIXELS
		),
		top: above >= WINDOW_MARGIN_PIXELS ? above : row.bottom + ROW_GAP_PIXELS
	};
}

/**
 * The card of a skill of the right column: just left of the column, over the tree, centred on its
 * row; right of the column when the window has no room on its left.
 */
export function besideColumn(column: Box, row: Box, card: Size, window: Size): CardPlace {
	const left = column.left - card.width - COLUMN_GAP_PIXELS;
	return {
		left: left >= WINDOW_MARGIN_PIXELS ? left : column.right + COLUMN_GAP_PIXELS,
		top: centredOn(row, card, window)
	};
}

/**
 * The card of a gem of the Skills tab: just right of what carries it (its badge, its mark or its
 * name), centred on it; left of it when there is no room on the right.
 */
export function besideGem(gem: Box, card: Size, window: Size): CardPlace {
	const right = gem.right + GEM_GAP_PIXELS;
	return {
		left:
			right + card.width <= window.width - WINDOW_MARGIN_PIXELS
				? right
				: Math.max(WINDOW_MARGIN_PIXELS, gem.left - card.width - GEM_GAP_PIXELS),
		top: centredOn(gem, card, window)
	};
}
