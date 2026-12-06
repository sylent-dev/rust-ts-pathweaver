// The glide of the view of the passive tree: the scale on a log scale, the centre in a line, both
// slowing to the end, and the clicks of − and + that add up during a glide.

import { describe, expect, it } from 'vitest';
import { type Glide, viewAlong, viewZoomedByAButton } from './tree-glide.ts';
import { hasEnded } from './tree-motion.ts';
import { CLOSEST_PIXELS_PER_UNIT, type TreeView } from './tree-view.ts';

const canvas = { widthPixels: 600, heightPixels: 400 };
const view: TreeView = { centre: { x: 1000, y: -500 }, pixelsPerUnit: 0.01 };

/** A glide of 200 milliseconds from a moment of 1,000. */
const glideTo = (to: TreeView, from: TreeView = view): Glide => ({
	from,
	to,
	startMilliseconds: 1000,
	durationMilliseconds: 200
});

describe('the glide of the view of the passive tree', () => {
	it('starts from its first view and ends on its last, exactly, and after it', () => {
		const glide = glideTo({ centre: { x: 3000, y: 700 }, pixelsPerUnit: 0.03 });

		expect([900, 1000, 1200, 1500].map((now) => viewAlong(glide, now))).toEqual([
			view,
			view,
			glide.to,
			glide.to
		]);
		expect([1000, 1199, 1200].map((now) => hasEnded(glide, now))).toEqual([false, false, true]);
	});

	it('zooms on a log scale, so that each step looks the same, slowing to the end', () => {
		const glide = glideTo({ centre: view.centre, pixelsPerUnit: 0.04 });

		// Half-way in time, seven eighths of the way: 1 − (1 − ½)³, on a log scale from 0.01 to
		// 0.04, so 0.01 × 4^⅞.
		const halfWay = viewAlong(glide, 1100);

		expect(halfWay.pixelsPerUnit).toBeCloseTo(0.01 * 4 ** (7 / 8), 12);
		expect(halfWay.centre).toEqual(view.centre);
	});

	it('moves the centre in a line, as far along as the zoom', () => {
		const glide = glideTo({ centre: { x: 3000, y: 300 }, pixelsPerUnit: 0.01 });

		const halfWay = viewAlong(glide, 1100);

		expect(halfWay.centre.x).toBeCloseTo(1000 + 2000 * (7 / 8), 9);
		expect(halfWay.centre.y).toBeCloseTo(-500 + 800 * (7 / 8), 9);
		expect(halfWay.pixelsPerUnit).toBeCloseTo(0.01, 12);
	});

	it('is at its end at once when it takes no time, as with less motion', () => {
		const glide = {
			...glideTo({ centre: { x: 0, y: 0 }, pixelsPerUnit: 0.02 }),
			durationMilliseconds: 0
		};

		expect(viewAlong(glide, 1000)).toEqual(glide.to);
		expect(hasEnded(glide, 1000)).toBe(true);
	});
});

describe('a click of − or +', () => {
	it('zooms around the middle of the canvas: its centre stays', () => {
		const zoomed = viewZoomedByAButton(view, canvas, undefined, 1.4);

		expect(zoomed.pixelsPerUnit).toBeCloseTo(0.014, 12);
		expect(zoomed.centre).toEqual(view.centre);
	});

	it('during a glide, goes on from the scale the glide was heading to, from where it is', () => {
		// The frame gliding: its centre moves too, and stops where it is.
		const glide = glideTo({ centre: { x: 3000, y: 300 }, pixelsPerUnit: 0.014 });
		const halfWay = viewAlong(glide, 1100);

		const zoomed = viewZoomedByAButton(halfWay, canvas, glide, 1.4);

		expect(zoomed.pixelsPerUnit).toBeCloseTo(0.0196, 12);
		expect(zoomed.centre).toEqual(halfWay.centre);
	});

	it('stays inside the bounds of the zoom', () => {
		const closest = { centre: view.centre, pixelsPerUnit: CLOSEST_PIXELS_PER_UNIT };

		expect(viewZoomedByAButton(closest, canvas, undefined, 1.4).pixelsPerUnit).toBe(
			CLOSEST_PIXELS_PER_UNIT
		);
	});
});
