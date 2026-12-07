// The passive tree in motion (specs.md, Window layout, the tree; js/tree-motion.js of the
// mock-up): its view and the strengths of its weapon sets, and the glide (tree-glide.ts) and the
// switch (tree-set-switch.ts) that move them, apart from its canvas (TreeCanvas.svelte), which
// gives it the moments of the frames of the screen and draws what it holds. A drag or the wheel
// moves the view at once, a glide stopped where it is; a click of − or + during a glide goes on
// from the scale it was heading to; another set shown swaps the strengths from where they are.

import type { WeaponSet } from '#lib/page/weapon-set.svelte.ts';
import { type Glide, viewAlong, viewZoomedByAButton } from './tree-glide.ts';
import { hasEnded, type Motion } from './tree-motion.ts';
import {
	type SetStrengths,
	type SetSwitch,
	strengthsAlong,
	strengthsShowing
} from './tree-set-switch.ts';
import {
	type CanvasMove,
	type CanvasSize,
	draggedBy,
	type TreeView,
	type ZoomAroundAPlace,
	zoomedView
} from './tree-view.ts';

/** The view of the tree and the strengths of its sets, and the motions under way that move them. */
export class TreeInMotion {
	#view: TreeView;
	#setStrengths: SetStrengths;
	/** The glide of the view under way, none when the view stays where it is. */
	#glide: Glide | undefined;
	/** The switch of the sets under way, none when their strengths stay as they are. */
	#setSwitch: SetSwitch | undefined;

	constructor(view: TreeView, setStrengths: SetStrengths) {
		this.#view = view;
		this.#setStrengths = setStrengths;
	}

	/** The view the tree is drawn at. */
	get view(): TreeView {
		return this.#view;
	}

	/** The opacity of the links taken of each weapon set alone. */
	get setStrengths(): SetStrengths {
		return this.#setStrengths;
	}

	/**
	 * Moves the view and the strengths to where their motions are at a moment of the screen;
	 * whether one is still under way, which asks for another frame.
	 */
	advance(nowMilliseconds: number): boolean {
		if (this.#glide !== undefined) {
			this.#view = viewAlong(this.#glide, nowMilliseconds);
			if (hasEnded(this.#glide, nowMilliseconds)) {
				this.#glide = undefined;
			}
		}
		if (this.#setSwitch !== undefined) {
			this.#setStrengths = strengthsAlong(this.#setSwitch, nowMilliseconds);
			if (hasEnded(this.#setSwitch, nowMilliseconds)) {
				this.#setSwitch = undefined;
			}
		}
		return this.#glide !== undefined || this.#setSwitch !== undefined;
	}

	/** Stops the glide where it is, as a drag of the tree starts. */
	stopTheGlide(): void {
		this.#glide = undefined;
	}

	/** Moves the view with the pointer that drags the tree. */
	dragBy(move: CanvasMove): void {
		this.#view = draggedBy(this.#view, move);
	}

	/** Zooms at once with the wheel, a glide stopped where it is. */
	zoomWithWheel(size: CanvasSize, zoom: ZoomAroundAPlace): void {
		this.#glide = undefined;
		this.#view = zoomedView(this.#view, size, zoom);
	}

	/** Glides from the view of the moment to another. */
	glideTo(to: TreeView, motion: Motion): void {
		this.#glide = { ...motion, from: this.#view, to };
	}

	/**
	 * Glides to the view of a click of − or +, around the middle of the canvas: during a glide,
	 * from the scale it was heading to, so that clicks in a row add up.
	 */
	zoomByAButton(size: CanvasSize, factor: number, motion: Motion): void {
		this.glideTo(viewZoomedByAButton(this.#view, size, this.#glide, factor), motion);
	}

	/** Swaps the strengths of the sets, from where they are, to show a weapon set. */
	showSet(weaponSet: WeaponSet, motion: Motion): void {
		this.#setSwitch = { ...motion, from: this.#setStrengths, to: strengthsShowing(weaponSet) };
	}
}
