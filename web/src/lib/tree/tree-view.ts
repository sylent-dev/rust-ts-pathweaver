// The view of the passive tree in its canvas (specs.md, Passive tree, and Window layout, the
// tree): which place of the tree is at the middle of the canvas and at which scale, the view
// that fits passives in it, those of a build, a drag and a zoom around a point. Its rules apart
// from its drawing (tree-drawing.ts) and from its canvas (TreeCanvas.svelte), from js/tree.js
// and js/tree-motion.js of the mock-up.

import type { DrawnTree } from '#lib/core.ts';
import type { TakenAtLevel } from './taken-at-level.ts';

/** A place of the tree, in its units: `x` to the right and `y` down from its centre. */
export interface TreePlace {
	x: number;
	y: number;
}

/** A place of the canvas, in pixels from its top left corner. */
export interface CanvasPlace {
	xPixels: number;
	yPixels: number;
}

/** A move on the canvas, in pixels: to the right and down. */
export interface CanvasMove {
	xPixels: number;
	yPixels: number;
}

/** The size of the canvas, in pixels of the page. */
export interface CanvasSize {
	widthPixels: number;
	heightPixels: number;
}

/** What the canvas shows of the tree. */
export interface TreeView {
	/** The place of the tree at the middle of the canvas. */
	centre: TreePlace;
	/** How many pixels of the canvas a unit of the tree takes. */
	pixelsPerUnit: number;
}

/**
 * The farthest a view goes, in pixels per unit of the tree (js/tree-motion.js of the mock-up,
 * 2i4): the whole tree of 0.5.5, 25,003 units high, in 125 pixels.
 */
export const FARTHEST_PIXELS_PER_UNIT = 0.005;

/**
 * The closest a view goes, in pixels per unit of the tree (js/tree-motion.js of the mock-up,
 * 2i4): the art of the game at the size of its sheets (`scale` of `PassiveSheets`, 0.5).
 */
export const CLOSEST_PIXELS_PER_UNIT = 0.5;

/**
 * The room left around the passives a view fits, in pixels, both sides together, so that their
 * frames don't touch the edges of the room (js/tree.js of the mock-up).
 */
const FITTED_MARGIN_PIXELS = 80;

/** How much a notch of the wheel zooms (js/tree.js of the mock-up). */
const ZOOM_OF_A_WHEEL_NOTCH = 1.2;

/**
 * What a wheel turned by one notch is taken to scroll, in each unit a browser counts in
 * (`deltaMode` of a `WheelEvent`: pixels, lines, pages), so that a touchpad, which scrolls a few
 * pixels at a time, zooms by as much less. Not read in the source of a browser nor measured on a
 * mouse: a mouse whose notch scrolls less zooms by less than 1.2 a notch, which the test of the
 * wheel of docs/tests/passive-tree.md counts (26 notches from the farthest to the closest).
 */
const SCROLL_OF_A_WHEEL_NOTCH = [100, 3, 1] as const;

/** A scale kept inside the bounds of the zoom. */
function scaleInBounds(pixelsPerUnit: number): number {
	return Math.min(CLOSEST_PIXELS_PER_UNIT, Math.max(FARTHEST_PIXELS_PER_UNIT, pixelsPerUnit));
}

/**
 * The scale that fits an extent of the tree, in its units, in a room of the canvas; no bound for
 * places in a line or a single one, as wide or as high as nothing.
 */
function scaleFitting(extent: number, roomPixels: number): number {
	return extent > 0 ? roomPixels / extent : Infinity;
}

/** Where a place of the tree is on the canvas, inside it or not. */
export function placeOnCanvas(view: TreeView, size: CanvasSize, place: TreePlace): CanvasPlace {
	return {
		xPixels: (place.x - view.centre.x) * view.pixelsPerUnit + size.widthPixels / 2,
		yPixels: (place.y - view.centre.y) * view.pixelsPerUnit + size.heightPixels / 2
	};
}

/** The place of the tree under a place of the canvas. */
export function placeInTree(view: TreeView, size: CanvasSize, place: CanvasPlace): TreePlace {
	return {
		x: view.centre.x + (place.xPixels - size.widthPixels / 2) / view.pixelsPerUnit,
		y: view.centre.y + (place.yPixels - size.heightPixels / 2) / view.pixelsPerUnit
	};
}

/**
 * The view that fits places of the tree in the room of the canvas above what covers its bottom
 * (the bar under the tree), their middle at the middle of that room, with room around them, as
 * close as the bounds of the zoom allow. Without a place, the centre of the tree.
 */
export function viewFitting(
	places: readonly TreePlace[],
	size: CanvasSize,
	coveredBottomPixels: number
): TreeView {
	if (places.length === 0) {
		return { centre: { x: 0, y: 0 }, pixelsPerUnit: CLOSEST_PIXELS_PER_UNIT };
	}
	let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity];
	for (const { x, y } of places) {
		left = Math.min(left, x);
		right = Math.max(right, x);
		top = Math.min(top, y);
		bottom = Math.max(bottom, y);
	}
	const pixelsPerUnit = scaleInBounds(
		Math.min(
			scaleFitting(right - left, size.widthPixels - FITTED_MARGIN_PIXELS),
			scaleFitting(bottom - top, size.heightPixels - coveredBottomPixels - FITTED_MARGIN_PIXELS)
		)
	);
	// The middle of the room above what covers the bottom is half of it higher than the middle of
	// the canvas.
	return {
		centre: {
			x: (left + right) / 2,
			y: (top + bottom) / 2 + coveredBottomPixels / 2 / pixelsPerUnit
		},
		pixelsPerUnit
	};
}

/**
 * The places of the passives the view of a build fits at a level (specs.md, Passive tree): those
 * it takes there or later, its ascendancy included; every passive drawn when it takes none.
 */
export function placesOfTheBuild(drawn: DrawnTree, takenAtLevel: TakenAtLevel): TreePlace[] {
	const places = drawn.passives.filter((_, place) => takenAtLevel[place] !== undefined);
	return places.length === 0 ? drawn.passives : places;
}

/** The view once the tree is dragged by a move of the pointer: the tree follows the pointer. */
export function draggedBy(view: TreeView, move: CanvasMove): TreeView {
	return {
		centre: {
			x: view.centre.x - move.xPixels / view.pixelsPerUnit,
			y: view.centre.y - move.yPixels / view.pixelsPerUnit
		},
		pixelsPerUnit: view.pixelsPerUnit
	};
}

/** A zoom of a view: by how much, and the place of the canvas the tree stays still under. */
export interface ZoomAroundAPlace {
	/** More than 1 closer, less than 1 farther. */
	factor: number;
	around: CanvasPlace;
}

/**
 * The view zoomed around a place of the canvas, inside the bounds of the zoom: what the tree
 * shows under that place stays under it.
 */
export function zoomedView(view: TreeView, size: CanvasSize, zoom: ZoomAroundAPlace): TreeView {
	const still = placeInTree(view, size, zoom.around);
	const pixelsPerUnit = scaleInBounds(view.pixelsPerUnit * zoom.factor);
	return {
		centre: {
			x: still.x - (zoom.around.xPixels - size.widthPixels / 2) / pixelsPerUnit,
			y: still.y - (zoom.around.yPixels - size.heightPixels / 2) / pixelsPerUnit
		},
		pixelsPerUnit
	};
}

/**
 * By how much a turn of the wheel zooms: closer when it scrolls up, by 1.2 a notch, and by as
 * much less for less than a notch (a touchpad); never more than a notch at a time, whatever a
 * device says it scrolled.
 */
export function zoomFactorOfWheel(wheel: Pick<WheelEvent, 'deltaY' | 'deltaMode'>): number {
	// The unit before the amount: Firefox counts in lines only for a page that reads `deltaMode`
	// first, and in pixels of its own otherwise (its `dom/events/WheelEvent.cpp`, read on
	// 2026-12-06).
	const scrollOfANotch = SCROLL_OF_A_WHEEL_NOTCH[wheel.deltaMode] ?? SCROLL_OF_A_WHEEL_NOTCH[0];
	const notches = Math.min(1, Math.max(-1, -wheel.deltaY / scrollOfANotch));
	return ZOOM_OF_A_WHEEL_NOTCH ** notches;
}
