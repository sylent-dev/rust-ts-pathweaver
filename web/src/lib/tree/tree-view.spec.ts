// The view of the passive tree in its canvas: what it shows where, the view that fits, a drag
// and a zoom around a point.

import { describe, expect, it } from 'vitest';
import type { DrawnPassive, PassiveAtLevel } from '#lib/core.ts';
import { passiveOfEveryBuild } from '#lib/game-data/game-data.test-helper.ts';
import { noPassiveAt } from '#lib/page/opened-build.test-helper.ts';
import { takenAtLevelOf } from './taken-at-level.ts';
import {
	CLOSEST_PIXELS_PER_UNIT,
	draggedBy,
	FARTHEST_PIXELS_PER_UNIT,
	placeInTree,
	placeOnCanvas,
	placesOfTheBuild,
	type TreeView,
	viewFitting,
	zoomedView,
	zoomFactorOfWheel
} from './tree-view.ts';

const canvas = { widthPixels: 600, heightPixels: 400 };
/** A bar over the bottom of the canvas, as high as the one under the tree. */
const BAR_PIXELS = 36;
/** A view off the centre of the tree, a unit of the tree a tenth of a pixel. */
const view: TreeView = { centre: { x: 1000, y: -500 }, pixelsPerUnit: 0.1 };

/** The units a browser counts a scroll in, `WheelEvent.DOM_DELTA_…`, which Node doesn't have. */
const [SCROLLED_IN_PIXELS, SCROLLED_IN_LINES, SCROLLED_IN_PAGES] = [0, 1, 2];

/** A turn of the wheel that scrolls pixels, as most browsers count it. */
const pixelsScrolled = (deltaY: number) => ({ deltaY, deltaMode: SCROLLED_IN_PIXELS });

describe('the view of the passive tree', () => {
	it('shows its centre at the middle of the canvas, x to the right and y down', () => {
		expect(
			[
				{ x: 1000, y: -500 },
				{ x: 2000, y: -500 },
				{ x: 1000, y: 500 }
			].map((place) => placeOnCanvas(view, canvas, place))
		).toEqual([
			{ xPixels: 300, yPixels: 200 },
			{ xPixels: 400, yPixels: 200 },
			{ xPixels: 300, yPixels: 300 }
		]);
	});

	it('reads the place of the tree under a place of the canvas', () => {
		expect(placeInTree(view, canvas, { xPixels: 400, yPixels: 300 })).toEqual({ x: 2000, y: 500 });
	});

	it('fits places wider than the canvas by their width, 40 pixels left on each side, above the bar', () => {
		const fitted = viewFitting(
			[
				{ x: -3000, y: 100 },
				{ x: 1000, y: 300 },
				{ x: 7400, y: 200 }
			],
			canvas,
			BAR_PIXELS
		);

		expect(fitted.pixelsPerUnit).toBe(0.05);
		expect(placeOnCanvas(fitted, canvas, { x: -3000, y: 100 }).xPixels).toBe(40);
		// Their middle at the middle of the 364 pixels above the bar of 36.
		expect(placeOnCanvas(fitted, canvas, { x: 2200, y: 200 })).toEqual({
			xPixels: 300,
			yPixels: 182
		});
	});

	it('fits places higher than the room above the bar by their height, 40 pixels from its edges', () => {
		const [highest, lowest] = [
			{ x: 0, y: -1000 },
			{ x: 100, y: 1272 }
		];
		const fitted = viewFitting([highest, lowest], canvas, BAR_PIXELS);

		// 2,272 units in the 284 pixels the bar of 36 and the margins leave of 400.
		expect(fitted).toEqual({ centre: { x: 50, y: 280 }, pixelsPerUnit: 0.125 });
		expect([highest, lowest].map((place) => placeOnCanvas(fitted, canvas, place).yPixels)).toEqual([
			40,
			400 - 36 - 40
		]);
	});

	it('fits no closer nor farther than the zoom goes', () => {
		const apart = (units: number) => [
			{ x: 0, y: 0 },
			{ x: units, y: units }
		];

		expect(
			[apart(10), apart(1_000_000), [{ x: 7, y: 9 }], []].map(
				(places) => viewFitting(places, canvas, 0).pixelsPerUnit
			)
		).toEqual([
			CLOSEST_PIXELS_PER_UNIT,
			FARTHEST_PIXELS_PER_UNIT,
			CLOSEST_PIXELS_PER_UNIT,
			CLOSEST_PIXELS_PER_UNIT
		]);
	});

	it('fits places in a line as close as the zoom goes, in a canvas as narrow as its margin too', () => {
		const asNarrowAsItsMargin = { widthPixels: 80, heightPixels: 400 };
		const inAColumn = [
			{ x: 7, y: 0 },
			{ x: 7, y: 10 }
		];

		expect(
			[[{ x: 7, y: 9 }], inAColumn].map(
				(places) => viewFitting(places, asNarrowAsItsMargin, 0).pixelsPerUnit
			)
		).toEqual([CLOSEST_PIXELS_PER_UNIT, CLOSEST_PIXELS_PER_UNIT]);
	});

	it('fits a single place at the middle of the room above the bar, and no place by the centre of the tree', () => {
		const single = { x: 7, y: 9 };
		const placeFitted = (coveredBottomPixels: number) =>
			placeOnCanvas(viewFitting([single], canvas, coveredBottomPixels), canvas, single);

		expect([BAR_PIXELS, 0].map(placeFitted)).toEqual([
			{ xPixels: 300, yPixels: 182 },
			{ xPixels: 300, yPixels: 200 }
		]);
		expect(viewFitting([], canvas, BAR_PIXELS).centre).toEqual({ x: 0, y: 0 });
	});

	it('moves the tree with the pointer that drags it, at the same scale', () => {
		const dragged = draggedBy(view, { xPixels: 30, yPixels: -20 });

		expect(dragged.pixelsPerUnit).toBe(0.1);
		// What was at the middle of the canvas went right and up with the pointer.
		expect(placeOnCanvas(dragged, canvas, view.centre)).toEqual({ xPixels: 330, yPixels: 180 });
	});

	it('zooms around a place of the canvas, what the tree shows there staying under it', () => {
		const around = { xPixels: 450, yPixels: 100 };
		const under = placeInTree(view, canvas, around);

		const zoomed = zoomedView(view, canvas, { factor: 2, around });

		expect(zoomed.pixelsPerUnit).toBe(0.2);
		expect(placeOnCanvas(zoomed, canvas, under)).toEqual(around);
		// The middle of the canvas, away from that place, shows another place of the tree.
		expect(zoomed.centre).toEqual({ x: 1750, y: -1000 });
	});

	it('zooms no closer nor farther than its bounds, the place still under the pointer', () => {
		const around = { xPixels: 0, yPixels: 0 };
		const under = placeInTree(view, canvas, around);

		const closest = zoomedView(view, canvas, { factor: 1000, around });
		const farthest = zoomedView(view, canvas, { factor: 1 / 1000, around });

		expect([closest.pixelsPerUnit, farthest.pixelsPerUnit]).toEqual([
			CLOSEST_PIXELS_PER_UNIT,
			FARTHEST_PIXELS_PER_UNIT
		]);
		for (const zoomed of [closest, farthest]) {
			const place = placeOnCanvas(zoomed, canvas, under);
			expect(place.xPixels).toBeCloseTo(0);
			expect(place.yPixels).toBeCloseTo(0);
		}
	});
});

describe('the passives the view of a build fits', () => {
	const passives: DrawnPassive[] = [
		passiveOfEveryBuild({ x: -100, y: 0, kind: 'small', iconIndex: undefined }),
		passiveOfEveryBuild({ x: 0, y: 50, kind: 'notable', iconIndex: undefined }),
		passiveOfEveryBuild({ x: 100, y: 0, kind: 'small', iconIndex: undefined })
	];
	const takenSo = (drawnPlace: number, state: PassiveAtLevel['state']): PassiveAtLevel => ({
		drawnPlace,
		state,
		weaponSets: 'bothSets',
		heldSince: state === 'takenLater' ? undefined : 1
	});

	it('are those the build takes at the level or later, not the others', () => {
		const atLevel = {
			...noPassiveAt(),
			passives: [takenSo(2, 'taken'), takenSo(1, 'takenLater')]
		};

		const drawn = { passives, links: [] };

		expect(placesOfTheBuild(drawn, takenAtLevelOf(drawn, atLevel))).toEqual([
			passives[1],
			passives[2]
		]);
	});

	it('are every passive drawn for a build that takes none', () => {
		const drawn = { passives, links: [] };

		expect(placesOfTheBuild(drawn, takenAtLevelOf(drawn, noPassiveAt()))).toEqual(passives);
	});
});

describe('the zoom of a turn of the wheel', () => {
	it('zooms closer by 1.2 for a notch scrolled up, farther by as much for one scrolled down', () => {
		expect([-100, 100].map((deltaY) => zoomFactorOfWheel(pixelsScrolled(deltaY)))).toEqual([
			1.2,
			1 / 1.2
		]);
	});

	it('zooms by as much less for less than a notch, as a touchpad scrolls', () => {
		expect(zoomFactorOfWheel(pixelsScrolled(-50))).toBeCloseTo(Math.sqrt(1.2));
		expect(zoomFactorOfWheel(pixelsScrolled(0))).toBe(1);
	});

	it('never zooms by more than a notch at a time', () => {
		expect([-960, 960].map((deltaY) => zoomFactorOfWheel(pixelsScrolled(deltaY)))).toEqual([
			1.2,
			1 / 1.2
		]);
	});

	it('reads the unit of a scroll before its amount, as Firefox asks to count in lines', () => {
		const read: string[] = [];

		zoomFactorOfWheel({
			get deltaMode() {
				read.push('deltaMode');
				return SCROLLED_IN_LINES;
			},
			get deltaY() {
				read.push('deltaY');
				return -3;
			}
		});

		expect(read).toEqual(['deltaMode', 'deltaY']);
	});

	it('counts a notch as three lines or one page where a browser scrolls by those', () => {
		expect(
			[
				{ deltaY: -3, deltaMode: SCROLLED_IN_LINES },
				{ deltaY: -1, deltaMode: SCROLLED_IN_PAGES }
			].map(zoomFactorOfWheel)
		).toEqual([1.2, 1.2]);
	});
});
