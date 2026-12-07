// SPDX-FileCopyrightText: 2026 Sylent
// SPDX-License-Identifier: CC-BY-NC-ND-4.0 (LICENSE-BRAND.md)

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

/** The outer ring of the mark, its three bars, in the accent. */
export const LOGO_MARK_FRAME_PATH =
	'M68.70 -98.00L84.87 -70.00L-84.87 -70.00L-68.70 -98.00ZM-119.22 -10.50L-50.52 108.50L-18.19 108.50L-103.06 -38.50ZM119.22 -10.50L56.58 98.00L40.41 70.00L103.06 -38.50Z';

/** The inner ring of the mark, its P, in the colour of the text around it. */
export const LOGO_MARK_P_PATH =
	'M-84.87 -49.00L6.06 108.50L38.39 108.50L-36.37 -21.00L36.37 -21.00L12.12 21.00L28.29 49.00L84.87 -49.00Z';
