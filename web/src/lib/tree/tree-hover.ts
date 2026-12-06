// The passive under the pointer on the canvas of the tree (specs.md, Passive tree: on hover, a
// passive shows its card; passiveAt of js/tree-hover.js of the mock-up), apart from the canvas
// that follows the pointer and from the card.

import type { DrawnTree } from '#lib/core.ts';
import { shapeRadiusPixels } from './tree-drawing.ts';
import { type CanvasPlace, type CanvasSize, placeOnCanvas, type TreeView } from './tree-view.ts';

/**
 * How far from its centre the pointer finds a passive drawn smaller than this, in pixels: a dot
 * from afar stays easy to reach (js/tree-hover.js of the mock-up).
 */
const SMALLEST_REACH_PIXELS = 8;

/** A passive under the pointer: its place among those drawn, and where it is drawn. */
export interface PassiveUnderPointer {
	/** Its place among the passives of `DrawnTree`, which the core reads its card by. */
	readonly drawnPlace: number;
	/** Its centre on the canvas. */
	readonly centre: CanvasPlace;
	/** The radius of its shape on the canvas, which its card lies beside. */
	readonly radiusPixels: number;
}

/**
 * The passive drawn under a place of the canvas: the nearest within the radius of its shape, or
 * within 8 pixels for one drawn smaller; none away from every passive. Every passive drawn is
 * looked at, as the drawing places each of them at every frame: no grid.
 */
export function passiveUnder(
	drawn: DrawnTree,
	view: TreeView,
	size: CanvasSize,
	pointer: CanvasPlace
): PassiveUnderPointer | undefined {
	let nearest: (PassiveUnderPointer & { distancePixels: number }) | undefined;
	for (const [drawnPlace, passive] of drawn.passives.entries()) {
		const centre = placeOnCanvas(view, size, passive);
		const distancePixels = Math.hypot(
			centre.xPixels - pointer.xPixels,
			centre.yPixels - pointer.yPixels
		);
		const radiusPixels = shapeRadiusPixels(passive.kind, view);
		const isWithinReach = distancePixels <= Math.max(radiusPixels, SMALLEST_REACH_PIXELS);
		if (isWithinReach && (nearest === undefined || distancePixels < nearest.distancePixels)) {
			nearest = { drawnPlace, centre, radiusPixels, distancePixels };
		}
	}
	if (nearest === undefined) {
		return undefined;
	}
	const { drawnPlace, centre, radiusPixels } = nearest;
	return { drawnPlace, centre, radiusPixels };
}
