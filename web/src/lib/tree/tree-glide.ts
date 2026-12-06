// The glide of the view of the passive tree from one view to another (specs.md, Window layout, the
// tree: the zoom; js/tree-motion.js of the mock-up, 2i4): − and + in 200 ms around the middle of
// the canvas, the frame in 350 ms, the zoom and the centre together, slowing to the end; and how far
// any motion of the tree has gone (the switch of the weapon set, tree-set-switch.ts). Its rules
// apart from its canvas (TreeCanvas.svelte), which asks for the view at each frame of the screen.

import { type CanvasSize, type TreeView, zoomedView } from './tree-view.ts';

/** How long − and + glide, in milliseconds. */
export const ZOOM_GLIDE_MILLISECONDS = 200;

/** How long the frame glides, in milliseconds: farther than a step of the zoom. */
export const FRAME_GLIDE_MILLISECONDS = 350;

/** How much − and + zoom at each click (js/tree.js of the mock-up). */
export const ZOOM_OF_A_BUTTON = 1.4;

/** A motion of the tree, from the moment it starts. */
export interface Motion {
	/** When it starts, in milliseconds, on the clock of the frames of the screen. */
	startMilliseconds: number;
	durationMilliseconds: number;
}

/** A glide of the view. */
export interface Glide extends Motion {
	from: TreeView;
	to: TreeView;
}

/** The curve that slows to its end: from 0 to 1 as the time goes from 0 to 1. */
function easeOut(time: number): number {
	return 1 - (1 - time) ** 3;
}

/** How far a motion has gone at a moment, from 0 before it starts to 1 once it has ended. */
function progressOf(motion: Motion, nowMilliseconds: number): number {
	if (motion.durationMilliseconds <= 0) {
		return 1;
	}
	const time = (nowMilliseconds - motion.startMilliseconds) / motion.durationMilliseconds;
	return Math.min(1, Math.max(0, time));
}

/** Whether a motion has ended at a moment. */
export function hasEnded(motion: Motion, nowMilliseconds: number): boolean {
	return progressOf(motion, nowMilliseconds) >= 1;
}

/** How far a motion has gone at a moment, slowing to its end: from 0 before it starts to 1 once it has ended. */
export function easedProgress(motion: Motion, nowMilliseconds: number): number {
	return easeOut(progressOf(motion, nowMilliseconds));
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
