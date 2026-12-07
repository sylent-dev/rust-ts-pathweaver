// The passive under the pointer on the canvas of the tree (specs.md, Passive tree: on hover, a
// passive shows its card; passiveAt of js/tree-hover.js of the mock-up), apart from the canvas
// that follows the pointer and from the card.

import type { Box } from '#lib/cards/card-placement.ts';
import type { DrawnTree } from '#lib/core.ts';
import { type ArtAtView, drawnRadiusPixels } from './passive-looks.ts';
import type { TakenAtLevel } from './taken-at-level.ts';
import { type CanvasPlace, type CanvasSize, placeOnCanvas, type TreeView } from './tree-view.ts';

/**
 * How far from its centre the pointer finds a passive drawn smaller than this, in pixels: a dot
 * from afar stays easy to reach (js/tree-hover.js of the mock-up).
 */
const SMALLEST_REACH_PIXELS = 8;

/** A passive under the pointer: its place among those drawn, and where it is drawn, in the pixels of the canvas. */
export interface PassiveOnTheCanvas {
	/** Its place among the passives of `DrawnTree`, which the core reads its card by. */
	readonly drawnPlace: number;
	/** Its centre on the canvas. */
	readonly centre: CanvasPlace;
	/** The radius it is drawn at on the canvas, which its card lies beside. */
	readonly radiusPixels: number;
}

/** What tells where the passives are drawn and how large: the tree, the level, the art. */
export interface PassivesDrawn {
	drawn: DrawnTree;
	takenAtLevel: TakenAtLevel;
	art: ArtAtView;
}

/**
 * The passive drawn under a place of the canvas: the nearest within the radius it is drawn at
 * (its frame once the art is drawn, else its shape), or within 8 pixels for one drawn smaller;
 * none away from every passive. Every passive drawn is looked at, as the drawing places each of
 * them at every frame: no grid.
 */
export function passiveUnder(
	{ drawn, takenAtLevel, art }: PassivesDrawn,
	view: TreeView,
	size: CanvasSize,
	pointer: CanvasPlace
): PassiveOnTheCanvas | undefined {
	let nearest: (PassiveOnTheCanvas & { distancePixels: number }) | undefined;
	for (const [drawnPlace, passive] of drawn.passives.entries()) {
		const centre = placeOnCanvas(view, size, passive);
		const distancePixels = Math.hypot(
			centre.xPixels - pointer.xPixels,
			centre.yPixels - pointer.yPixels
		);
		const radiusPixels = drawnRadiusPixels(passive, takenAtLevel[drawnPlace], art, view);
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

/** A passive under the pointer, as the page places its card: in the pixels of the window. */
export interface PassiveOnThePage {
	/** Its place among the passives of `DrawnTree`. */
	readonly drawnPlace: number;
	/** The box it is drawn in: its frame, or its shape. */
	readonly passiveBox: Box;
	/** The box of the canvas of the tree, which its card stays inside. */
	readonly treeBox: Box;
}

/** A passive under the pointer on a canvas whose box in the window is `canvasBox`. */
export function passiveOnThePage(passive: PassiveOnTheCanvas, canvasBox: Box): PassiveOnThePage {
	const { drawnPlace, centre, radiusPixels } = passive;
	const { left, top, right, bottom } = canvasBox;
	const x = left + centre.xPixels;
	const y = top + centre.yPixels;
	return {
		drawnPlace,
		passiveBox: {
			left: x - radiusPixels,
			top: y - radiusPixels,
			right: x + radiusPixels,
			bottom: y + radiusPixels
		},
		// Its four edges alone, rather than the `DOMRect` the page measured.
		treeBox: { left, top, right, bottom }
	};
}
