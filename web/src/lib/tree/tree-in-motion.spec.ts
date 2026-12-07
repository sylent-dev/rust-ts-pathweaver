// The passive tree in motion: its view and the strengths of its sets moved along their glide and
// their switch at the moments of the screen, a drag or the wheel stopping a glide where it is, the
// clicks of − and + adding up during a glide.

import { describe, expect, it } from 'vitest';
import { ZOOM_OF_A_BUTTON } from './tree-glide.ts';
import { TreeInMotion } from './tree-in-motion.ts';
import { SET_SWITCH_MILLISECONDS, strengthsShowing } from './tree-set-switch.ts';
import { draggedBy, type TreeView, zoomedView } from './tree-view.ts';

const size = { widthPixels: 600, heightPixels: 400 };
const view: TreeView = { centre: { x: 1000, y: -500 }, pixelsPerUnit: 0.01 };
const farther: TreeView = { centre: { x: 3000, y: 700 }, pixelsPerUnit: 0.005 };

/** A motion from a moment, of 200 milliseconds unless given another duration. */
const startingAt = (startMilliseconds: number, durationMilliseconds = 200) => ({
	startMilliseconds,
	durationMilliseconds
});

/** The tree at its view, set I shown. */
const treeAtRest = () => new TreeInMotion(view, strengthsShowing(1));

describe('the passive tree in motion', () => {
	it('stays where it is, asking for no frame, without a motion under way', () => {
		const tree = treeAtRest();

		expect(tree.advance(5000)).toBe(false);
		expect([tree.view, tree.setStrengths]).toEqual([view, strengthsShowing(1)]);
	});

	it('glides to a view, asking for frames until it is there', () => {
		const tree = treeAtRest();
		tree.glideTo(farther, startingAt(1000));

		const isMovingHalfWay = tree.advance(1100);
		const halfWay = tree.view;
		const isMovingAtTheEnd = tree.advance(1200);

		expect([isMovingHalfWay, isMovingAtTheEnd]).toEqual([true, false]);
		expect(halfWay).not.toEqual(view);
		expect(halfWay).not.toEqual(farther);
		expect(tree.view).toEqual(farther);
	});

	it('glides from where the view is when another glide starts during one', () => {
		const tree = treeAtRest();
		tree.glideTo(farther, startingAt(1000));
		tree.advance(1100);
		const halfWay = tree.view;
		const closer: TreeView = { centre: { x: 0, y: 0 }, pixelsPerUnit: 0.04 };

		tree.glideTo(closer, startingAt(1100));
		tree.advance(1100);
		const atTheTurn = tree.view;
		tree.advance(1300);

		// Neither from the start of the glide before, nor from where it was heading.
		expect(atTheTurn).toEqual(halfWay);
		expect(tree.view).toEqual(closer);
	});

	it('is at the end of a motion of no time at the next frame, as with less motion', () => {
		const tree = treeAtRest();
		tree.glideTo(farther, startingAt(1000, 0));
		tree.showSet(2, startingAt(1000, 0));

		expect(tree.advance(1000)).toBe(false);
		expect([tree.view, tree.setStrengths]).toEqual([farther, strengthsShowing(2)]);
	});

	it('adds up the clicks of a glide, going on from the scale it was heading to', () => {
		const tree = treeAtRest();
		tree.zoomByAButton(size, 1 / ZOOM_OF_A_BUTTON, startingAt(1000));
		tree.advance(1050);

		tree.zoomByAButton(size, 1 / ZOOM_OF_A_BUTTON, startingAt(1050));
		tree.advance(1250);

		// Where a click from the view of the moment would stop between 1.4 and 1.4².
		expect(tree.view.pixelsPerUnit).toBeCloseTo(0.01 / ZOOM_OF_A_BUTTON ** 2, 12);
		expect(tree.view.centre).toEqual(view.centre);
	});

	it('stops a glide where it is when the tree is dragged', () => {
		const tree = treeAtRest();
		tree.glideTo(farther, startingAt(1000));
		tree.advance(1100);
		const halfWay = tree.view;

		tree.stopTheGlide();
		tree.dragBy({ xPixels: 10, yPixels: 0 });

		expect(tree.advance(1300)).toBe(false);
		expect(tree.view).toEqual(draggedBy(halfWay, { xPixels: 10, yPixels: 0 }));
	});

	it('stops a glide where it is when the wheel turns', () => {
		const tree = treeAtRest();
		tree.glideTo(farther, startingAt(1000));
		tree.advance(1100);
		const halfWay = tree.view;
		const zoom = { factor: 1.2, around: { xPixels: 40, yPixels: 100 } };

		tree.zoomWithWheel(size, zoom);

		expect(tree.advance(1300)).toBe(false);
		expect(tree.view).toEqual(zoomedView(halfWay, size, zoom));
	});

	it('swaps the strengths of the sets from where they are when another is shown during a switch', () => {
		const tree = treeAtRest();
		tree.showSet(2, startingAt(1000, SET_SWITCH_MILLISECONDS));
		tree.advance(1090);
		const halfWay = tree.setStrengths;

		tree.showSet(1, startingAt(1090, SET_SWITCH_MILLISECONDS));
		tree.advance(1090);
		const atTheTurn = tree.setStrengths;
		tree.advance(1090 + SET_SWITCH_MILLISECONDS);

		expect(halfWay).not.toEqual(strengthsShowing(1));
		expect(atTheTurn).toEqual(halfWay);
		expect(tree.setStrengths).toEqual(strengthsShowing(1));
	});

	it('asks for frames until both the glide and the switch have ended', () => {
		const tree = treeAtRest();
		tree.glideTo(farther, startingAt(1000));
		tree.showSet(2, startingAt(1000, SET_SWITCH_MILLISECONDS));

		expect([1000 + SET_SWITCH_MILLISECONDS, 1199, 1200].map((now) => tree.advance(now))).toEqual([
			true,
			true,
			false
		]);
	});
});
