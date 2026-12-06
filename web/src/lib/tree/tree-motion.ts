// How far a motion of the passive tree has gone (js/tree-motion.js of the mock-up, 2i4): the glide
// of its view (tree-glide.ts) and the switch of its weapon sets (tree-set-switch.ts), each slowing
// to its end, on the clock of the frames of the screen.

/** A motion of the tree, from the moment it starts. */
export interface Motion {
	/** When it starts, in milliseconds, on the clock of the frames of the screen. */
	startMilliseconds: number;
	durationMilliseconds: number;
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
