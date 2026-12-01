import { describe, expect, it } from 'vitest';
import { LOGO_MARK_SQUARE } from '#lib/brand/logo-mark.ts';
import {
	markPlaceOnPaper,
	PAPER_LEFT_PIXELS,
	PAPER_ROW_PIXELS,
	PAPER_TRIANGLE_PIXELS,
	type FootSize
} from './foot-mark.ts';

/** A point of the drawing of the mark, in its units. */
type Point = readonly [number, number];

/** Where the line through `a` and `b` is at the height `y`. */
function acrossAt([ax, ay]: Point, [bx, by]: Point, y: number): number {
	return ax + ((y - ay) * (bx - ax)) / (by - ay);
}

// The outer ring as LogoMark.svelte draws it: the top edge of its top bar, and two points of the
// outer edge of each side bar, written to the hundredth.
const TOP_EDGE = -98;
const LEFT_EDGE: [Point, Point] = [
	[-119.22, -10.5],
	[-50.52, 108.5]
];
const RIGHT_EDGE: [Point, Point] = [
	[119.22, -10.5],
	[56.58, 98]
];

/** The top left and top right corners of the outer triangle of the mark, in pixels of the foot. */
function outerCorners(foot: FootSize): { left: Point; right: Point } {
	const place = markPlaceOnPaper(foot);
	const toPixels = (x: number, y: number): Point => [
		place.leftPixels + ((x - LOGO_MARK_SQUARE.left) * place.sidePixels) / LOGO_MARK_SQUARE.side,
		place.topPixels + ((y - LOGO_MARK_SQUARE.top) * place.sidePixels) / LOGO_MARK_SQUARE.side
	];
	return {
		left: toPixels(acrossAt(...LEFT_EDGE, TOP_EDGE), TOP_EDGE),
		right: toPixels(acrossAt(...RIGHT_EDGE, TOP_EDGE), TOP_EDGE)
	};
}

/** Whether a point is a crossing of the lines of the paper of the foot. */
function isCrossingOfPaper([x, y]: Point): boolean {
	const row = Math.round(y / PAPER_ROW_PIXELS);
	const rowStart = PAPER_LEFT_PIXELS + (Math.abs(row) % 2 === 1 ? PAPER_TRIANGLE_PIXELS / 2 : 0);
	const column = (x - rowStart) / PAPER_TRIANGLE_PIXELS;
	return (
		Math.abs(y - row * PAPER_ROW_PIXELS) < 0.01 && Math.abs(column - Math.round(column)) < 0.001
	);
}

/** Feet of the widths of the page, from the narrowest window, and of a few heights. */
const FOOT_SIZES: FootSize[] = [
	{ widthPixels: 900, heightPixels: 213 },
	{ widthPixels: 1280, heightPixels: 213 },
	{ widthPixels: 1440, heightPixels: 240 },
	{ widthPixels: 1920, heightPixels: 199 },
	{ widthPixels: 2560, heightPixels: 260 }
];

describe('the mark in the watermark of the foot', () => {
	it('lays the outer triangle of the mark on the paper: its top corners on two crossings, four triangles apart', () => {
		for (const foot of FOOT_SIZES) {
			const { left, right } = outerCorners(foot);

			expect([isCrossingOfPaper(left), isCrossingOfPaper(right)]).toEqual([true, true]);
			expect(right[0] - left[0]).toBeCloseTo(4 * PAPER_TRIANGLE_PIXELS, 1);
		}
	});

	it('draws the mark about 270 pixels wide', () => {
		expect(markPlaceOnPaper({ widthPixels: 1280, heightPixels: 213 }).sidePixels).toBeCloseTo(
			270,
			0
		);
	});

	it('lays the mark on the crossing nearest to where the owner set it: its middle at 76 % of the width, 42 % of it under the bottom edge', () => {
		for (const foot of FOOT_SIZES) {
			const place = markPlaceOnPaper(foot);
			const middle = place.leftPixels + place.sidePixels / 2;
			const cut = (place.topPixels + place.sidePixels - foot.heightPixels) / place.sidePixels;

			expect(Math.abs(middle - foot.widthPixels * 0.76)).toBeLessThanOrEqual(
				PAPER_TRIANGLE_PIXELS / 2
			);
			expect(Math.abs(cut - 0.42) * place.sidePixels).toBeLessThanOrEqual(PAPER_ROW_PIXELS / 2);
		}
	});
});
