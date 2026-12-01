// The geometry of the mark of Pathweaver (LogoMark.svelte), in the units of its drawing: the
// centre of its two rings at 0 0, y down. Its rules are those of the mock-up
// (docs/mockups/pathweaver/js/logo-mark.js, the weight 88 · Bold: bars of 28, gaps of 21).

/**
 * The square the mark is drawn in, its viewBox: the mark centred in it, so that its rings, wider
 * than high, keep their middle at the middle of the square.
 */
export const LOGO_MARK_SQUARE = { left: -119.22, top: -113.97, side: 238.45 } as const;

/**
 * How far the top edge of the outer ring is above the centre: two steps of a bar and a gap. The
 * outer ring is a triangle pointing down, its corners cut, its edges at 60°: its top edge
 * `2 × √3 × LOGO_MARK_OUTER_REACH` wide, were its corners not cut.
 */
export const LOGO_MARK_OUTER_REACH = 98;

/** The viewBox of the drawing of the mark, its square. */
export const LOGO_MARK_VIEW_BOX = [
	LOGO_MARK_SQUARE.left,
	LOGO_MARK_SQUARE.top,
	LOGO_MARK_SQUARE.side,
	LOGO_MARK_SQUARE.side
].join(' ');
