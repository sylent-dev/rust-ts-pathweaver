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
export interface CardPosition {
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
/** How far right (or left) of the mark of a note of the Skills tab its card lies. */
const NOTE_MARK_GAP_PIXELS = 8;
/** How far right (or left) of the window of « N changes » the card of a note of its lines lies. */
const CHANGES_WINDOW_GAP_PIXELS = 8;
/** How far right (or left) of the shape of a passive its card lies (js/tree-hover.js). */
const PASSIVE_GAP_PIXELS = 12;
/** The room the card of a passive keeps from the top and the bottom of the tree (js/tree-hover.js). */
const TREE_MARGIN_PIXELS = 8;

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
export function aboveSupport(mark: Box, row: Box, card: Size, window: Size): CardPosition {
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
 * The card of a skill of the right column, or of the mark of a note there: just left of the
 * column, over the tree, centred on what it is about (the row of the skill, the mark); right of
 * the column when the window has no room on its left, inside the window all the same (never in
 * a window of 900 pixels or more, the narrowest the page is drawn for).
 */
export function besideColumn(column: Box, about: Box, card: Size, window: Size): CardPosition {
	const left = column.left - card.width - COLUMN_GAP_PIXELS;
	return {
		left: within(
			left >= WINDOW_MARGIN_PIXELS ? left : column.right + COLUMN_GAP_PIXELS,
			WINDOW_MARGIN_PIXELS,
			window.width - card.width - WINDOW_MARGIN_PIXELS
		),
		top: centredOn(about, card, window)
	};
}

/** A card this far right of what carries it, centred on it; left of it without room on the right. */
function beside(carrier: Box, gapPixels: number, card: Size, window: Size): CardPosition {
	const right = carrier.right + gapPixels;
	return {
		left:
			right + card.width <= window.width - WINDOW_MARGIN_PIXELS
				? right
				: Math.max(WINDOW_MARGIN_PIXELS, carrier.left - card.width - gapPixels),
		top: centredOn(carrier, card, window)
	};
}

/**
 * The card of a gem of the Skills tab: just right of what carries it (its badge, its mark or its
 * name), centred on it; left of it when there is no room on the right.
 */
export function besideGem(gem: Box, card: Size, window: Size): CardPosition {
	return beside(gem, GEM_GAP_PIXELS, card, window);
}

/** The card of the mark of a note of the Skills tab: just right of it, or left without room. */
export function besideNoteMark(mark: Box, card: Size, window: Size): CardPosition {
	return beside(mark, NOTE_MARK_GAP_PIXELS, card, window);
}

/**
 * The card of the mark of a note of the window of « N changes »: just right of the window, over
 * what the page shows there, centred on the mark; left of the window when there is no room on its
 * right, inside the window of the browser all the same.
 */
export function besideChangesWindow(
	changesWindow: Box,
	mark: Box,
	card: Size,
	window: Size
): CardPosition {
	return {
		left: beside(changesWindow, CHANGES_WINDOW_GAP_PIXELS, card, window).left,
		top: centredOn(mark, card, window)
	};
}

/**
 * The card of a passive of the tree (`specs.md`, Passive tree): beside its shape, on the side of
 * the tree with more room, right of a passive of the left half and left of one of the right half,
 * so that the pointer goes from one passive to the next without crossing it; centred on it, but
 * kept 8 pixels inside the tree, and inside the window all the same.
 */
export function besidePassive(passive: Box, tree: Box, card: Size, window: Size): CardPosition {
	const isInTheLeftHalf = passive.left + passive.right < tree.left + tree.right;
	const left = isInTheLeftHalf
		? passive.right + PASSIVE_GAP_PIXELS
		: passive.left - PASSIVE_GAP_PIXELS - card.width;
	const middle = (passive.top + passive.bottom) / 2;
	const top = within(
		middle - card.height / 2,
		tree.top + TREE_MARGIN_PIXELS,
		tree.bottom - card.height - TREE_MARGIN_PIXELS
	);
	return {
		left: within(left, WINDOW_MARGIN_PIXELS, window.width - card.width - WINDOW_MARGIN_PIXELS),
		top: within(top, WINDOW_MARGIN_PIXELS, window.height - card.height - WINDOW_MARGIN_PIXELS)
	};
}
