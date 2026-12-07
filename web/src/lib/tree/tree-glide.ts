// The glide of the view of the passive tree from one view to another (specs.md, Window layout, the
// tree: the zoom; js/tree-motion.js of the mock-up, 2i4): − and + in 200 ms around the middle of
// the canvas, the fit of the build in 350 ms, the zoom and the centre together, slowing to the end
// (tree-motion.ts). Its rules apart from its canvas (TreeCanvas.svelte), which asks for the view at
// each frame of the screen.

import { easedProgress, hasEnded, type Motion } from './tree-motion.ts';
import { type CanvasSize, type TreeView, zoomedView } from './tree-view.ts';

/** How long − and + glide, in milliseconds. */
export const ZOOM_GLIDE_MILLISECONDS = 200;

/** How long the fit of the build glides, in milliseconds: farther than a step of the zoom. */
export const FIT_GLIDE_MILLISECONDS = 350;

/** How much − and + zoom at each click (js/tree.js of the mock-up). */
export const ZOOM_OF_A_BUTTON = 1.4;

/** A glide of the view. */
export interface Glide extends Motion {
	from: TreeView;
	to: TreeView;
}

/**
 * The view at a moment of a glide: the scale on a log scale, so that each step of the zoom looks
 * the same, and the centre in a line, both slowing to the end. A zoom that keeps its centre
 * keeps it all along. Once it has ended, its view exactly.
 */
export function viewAlong(glide: Glide, nowMilliseconds: number): TreeView {
	const { from, to } = glide;
	if (hasEnded(glide, nowMilliseconds)) {
		return to;
	}
	const progress = easedProgress(glide, nowMilliseconds);
	return {
		centre: {
			x: from.centre.x + (to.centre.x - from.centre.x) * progress,
			y: from.centre.y + (to.centre.y - from.centre.y) * progress
		},
		pixelsPerUnit: from.pixelsPerUnit * (to.pixelsPerUnit / from.pixelsPerUnit) ** progress
	};
}

/**
 * The view a click of − or + glides to, around the middle of the canvas, inside the bounds of the
 * zoom: during a glide, from the scale it was heading to, so that clicks in a row add up.
 */
export function viewZoomedByAButton(
	view: TreeView,
	size: CanvasSize,
	glide: Glide | undefined,
	factor: number
): TreeView {
	const heading = {
		centre: view.centre,
		pixelsPerUnit: glide?.to.pixelsPerUnit ?? view.pixelsPerUnit
	};
	return zoomedView(heading, size, {
		factor,
		around: { xPixels: size.widthPixels / 2, yPixels: size.heightPixels / 2 }
	});
}
