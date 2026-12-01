// The mark in the watermark of the foot of the site, laid on the triangles of its paper (specs.md,
// Window layout: the foot of the site; the owner, 2026-11-30): the mark and the paper share their
// angles, so the outer triangle of the mark, four triangles of the paper wide, laid with its top
// left corner on a crossing of the paper, runs its three outer edges on lines of the paper.

import { LOGO_MARK_OUTER_REACH, LOGO_MARK_SQUARE } from '#lib/brand/logo-mark.ts';

/** The width of a triangle of the paper of the foot, set by the owner on a slider (the mock-up). */
export const PAPER_TRIANGLE_PIXELS = 96;

/** The height of a row of triangles of the paper. */
export const PAPER_ROW_PIXELS = (PAPER_TRIANGLE_PIXELS * Math.sqrt(3)) / 2;

/**
 * How far from the left edge of the foot the first crossing of the top row of the paper is (the
 * mock-up); the crossings of every other row are half a triangle further on.
 */
export const PAPER_LEFT_PIXELS = 12;

/** How many triangles of the paper the outer triangle of the mark spans. */
const MARK_TRIANGLES = 4;

/**
 * Where the owner set the mark by eye before it was laid on the paper (the mock-up): its middle at
 * 76 % of the width of the foot, 42 % of its square under the bottom edge.
 */
const MARK_MIDDLE_ACROSS = 0.76;
const MARK_CUT_BY_BOTTOM = 0.42;

/** The size of the foot of the site, measured once drawn. */
export interface FootSize {
	widthPixels: number;
	heightPixels: number;
}

/** Where the square of the mark lies in the foot, from its top left corner, and its side. */
export interface MarkPlace {
	leftPixels: number;
	topPixels: number;
	sidePixels: number;
}

/**
 * The place of the mark in the foot: its outer triangle on the crossing of the paper nearest to
 * where the owner set it by eye, which moves with the size of the foot.
 */
export function markPlaceOnPaper({ widthPixels, heightPixels }: FootSize): MarkPlace {
	const outerTriangleWidth = 2 * Math.sqrt(3) * LOGO_MARK_OUTER_REACH;
	const pixelsPerUnit = (MARK_TRIANGLES * PAPER_TRIANGLE_PIXELS) / outerTriangleWidth;
	const sidePixels = LOGO_MARK_SQUARE.side * pixelsPerUnit;
	// The top left corner of the outer triangle, from the top left corner of the square.
	const cornerX = (-outerTriangleWidth / 2 - LOGO_MARK_SQUARE.left) * pixelsPerUnit;
	const cornerY = (-LOGO_MARK_OUTER_REACH - LOGO_MARK_SQUARE.top) * pixelsPerUnit;
	const leftByEye = widthPixels * MARK_MIDDLE_ACROSS - sidePixels / 2;
	const topByEye = heightPixels - sidePixels * (1 - MARK_CUT_BY_BOTTOM);
	const row = Math.round((topByEye + cornerY) / PAPER_ROW_PIXELS);
	const rowStart = PAPER_LEFT_PIXELS + (Math.abs(row) % 2 === 1 ? PAPER_TRIANGLE_PIXELS / 2 : 0);
	const column = Math.round((leftByEye + cornerX - rowStart) / PAPER_TRIANGLE_PIXELS);
	return {
		leftPixels: rowStart + column * PAPER_TRIANGLE_PIXELS - cornerX,
		topPixels: row * PAPER_ROW_PIXELS - cornerY,
		sidePixels
	};
}
