// The switch of the weapon set shown on the passive tree (specs.md, Passive tree: the weapon sets;
// S1 of three, the owner, 2026-11-20; js/tree-motion.js of the mock-up): the links taken of one
// set alone strong for the set shown, faint for the other, the two swapping their strength in
// 180 ms, slowing to the end. Its rules apart from its canvas (TreeCanvas.svelte), which asks for
// the strengths at each frame of the screen.

import type { WeaponSet } from '#lib/inventory/inventory-cells.ts';
import { easedProgress, hasEnded, type Motion } from './tree-glide.ts';

/** How long the two sets take to swap their strength, in milliseconds. */
export const SET_SWITCH_MILLISECONDS = 180;

/** The opacity of the links of the weapon set the switch doesn't show. */
const FAINT_SET_STRENGTH = 0.35;

/** The opacity of the links taken of each weapon set alone, from 0 to 1. */
export interface SetStrengths {
	firstSet: number;
	secondSet: number;
}

/** The strengths of the sets at rest, a weapon set shown: strong, the other faint. */
export function strengthsShowing(weaponSet: WeaponSet): SetStrengths {
	return weaponSet === 1
		? { firstSet: 1, secondSet: FAINT_SET_STRENGTH }
		: { firstSet: FAINT_SET_STRENGTH, secondSet: 1 };
}

/** A switch of the set shown, from the strengths the sets had when it started. */
export interface SetSwitch extends Motion {
	from: SetStrengths;
	to: SetStrengths;
}

/**
 * The strengths of the sets at a moment of a switch, each in a line, slowing to the end; once it
 * has ended, those it went to exactly.
 */
export function strengthsAlong(setSwitch: SetSwitch, nowMilliseconds: number): SetStrengths {
	const { from, to } = setSwitch;
	if (hasEnded(setSwitch, nowMilliseconds)) {
		return to;
	}
	const progress = easedProgress(setSwitch, nowMilliseconds);
	return {
		firstSet: from.firstSet + (to.firstSet - from.firstSet) * progress,
		secondSet: from.secondSet + (to.secondSet - from.secondSet) * progress
	};
}
