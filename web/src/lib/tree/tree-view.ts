// The view of the passive tree in its canvas (specs.md, Passive tree, and Window layout, the
// tree): which place of the tree is at the middle of the canvas and at which scale, the frame
// that fits passives in it, a drag and a zoom around a point. Its rules apart from its drawing
// (tree-drawing.ts) and from its canvas (PassiveTree.svelte), from js/tree.js and
// js/tree-motion.js of the mock-up.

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
 * The bounds of the scale of a view, in pixels per unit of the tree (js/tree-motion.js of the
 * mock-up, 2i4): from afar, the whole tree of 0.5.5, 25,200 units wide, in 126 pixels; from
 * close, the art of the game at the size of its sheets (`scale` of `PassiveSheets`, 0.5).
 */
export const FARTHEST_PIXELS_PER_UNIT = 0.005;
export const CLOSEST_PIXELS_PER_UNIT = 0.5;

/**
 * The room left around the passives a view fits, in pixels, both sides together, so that their
 * frames don't touch the edges of the canvas (js/tree.js of the mock-up).
 */
const FITTED_MARGIN_PIXELS = 80;

/** How much a notch of the wheel zooms (js/tree.js of the mock-up). */
const ZOOM_OF_A_WHEEL_NOTCH = 1.2;

/**
 * What a wheel turned by one notch scrolls, in each unit a browser counts in (`deltaMode` of a
 * `WheelEvent`: pixels, lines, pages), so that a touchpad, which scrolls a few pixels at a time,
 * zooms by as much less.
 */
const SCROLL_OF_A_WHEEL_NOTCH = [100, 3, 1] as const;

/** A scale kept inside the bounds of the zoom. */
function scaleInBounds(pixelsPerUnit: number): number {
	return Math.min(CLOSEST_PIXELS_PER_UNIT, Math.max(FARTHEST_PIXELS_PER_UNIT, pixelsPerUnit));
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
 * The view that fits places of the tree in the canvas, their middle at its middle, with room
 * around them, as close as the bounds of the zoom allow. Without a place, the centre of the tree.
 */
export function viewFitting(places: readonly TreePlace[], size: CanvasSize): TreeView {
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
	// Places in a line, or a single one, are as wide or as high as nothing: as close as allowed.
	const pixelsPerUnit = Math.min(
		(size.widthPixels - FITTED_MARGIN_PIXELS) / (right - left),
		(size.heightPixels - FITTED_MARGIN_PIXELS) / (bottom - top)
	);
	return {
		centre: { x: (left + right) / 2, y: (top + bottom) / 2 },
		pixelsPerUnit: scaleInBounds(pixelsPerUnit)
	};
}

/** The view once the tree is dragged by a move of the pointer: the tree follows the pointer. */
export function draggedBy(view: TreeView, move: CanvasPlace): TreeView {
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
	const scrollOfANotch = SCROLL_OF_A_WHEEL_NOTCH[wheel.deltaMode] ?? SCROLL_OF_A_WHEEL_NOTCH[0];
	const notches = Math.min(1, Math.max(-1, -wheel.deltaY / scrollOfANotch));
	return ZOOM_OF_A_WHEEL_NOTCH ** notches;
}
