// The canvas of the passive tree in a real browser: framed whole in its box, dragged with the
// pointer, zoomed with the wheel, drawn again when its box changes and once its art has loaded.

import { flushSync } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DrawnPassive } from '#lib/core.ts';
import type { TreeOfTheGame } from '#lib/game-data/game-data.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import '#lib/style/tokens.css';
import TreeCanvas from './TreeCanvas.svelte';
import { isPaintedAt, pixelAt, treeOf } from './tree.test-helper.ts';

afterEach(() => {
	unmountEveryComponent();
	document.body.replaceChildren();
});

/** The box the canvas fills, at the top left corner of the page. */
function boxOf(widthPixels: number, heightPixels: number): HTMLElement {
	const box = document.createElement('div');
	box.style.cssText = `position: absolute; left: 0; top: 0; width: ${widthPixels}px; height: ${heightPixels}px;`;
	document.body.append(box);
	return box;
}

/** The canvas of a tree in a box of 280 by 200 pixels, once it has drawn its tree. */
async function shownCanvas(tree: TreeOfTheGame, box = boxOf(280, 200)): Promise<HTMLCanvasElement> {
	mountForTest(TreeCanvas, { target: box, props: { tree } });
	flushSync();
	const canvas = box.querySelector('canvas');
	if (canvas === null) {
		throw new Error('no canvas');
	}
	await expect.poll(() => canvas.width).toBe(Math.round(box.clientWidth * devicePixelRatio));
	return canvas;
}

/**
 * Two notables 2,000 units apart, which a box of 280 pixels fits at a tenth of a pixel a unit:
 * 40 pixels from its left and right edges, at its mid-height, 4 pixels of radius.
 */
const twoNotables: DrawnPassive[] = [
	{ x: -1000, y: 0, kind: 'notable', iconIndex: undefined },
	{ x: 1000, y: 0, kind: 'notable', iconIndex: undefined }
];

/** Whether the canvas holds something at each of these places of its box. */
function paintedAt(canvas: HTMLCanvasElement, places: [x: number, y: number][]): boolean[] {
	return places.map(([x, y]) => isPaintedAt(canvas, x, y));
}

/** An event of the mouse at a place of the box of the canvas. */
function atPlace(x: number, y: number): PointerEventInit {
	return {
		bubbles: true,
		cancelable: true,
		pointerId: 1,
		pointerType: 'mouse',
		button: 0,
		clientX: x,
		clientY: y
	};
}

describe('the canvas of the passive tree', () => {
	it('frames the whole tree in its box when it first shows', async () => {
		const canvas = await shownCanvas(treeOf(twoNotables));

		expect(
			paintedAt(canvas, [
				[40, 100],
				[240, 100],
				[140, 100],
				[20, 100]
			])
		).toEqual([true, true, false, false]);
	});

	it('says what it draws to a screen reader', async () => {
		const canvas = await shownCanvas(treeOf(twoNotables));

		expect(canvas.textContent.trim()).toBe('Passive tree');
	});

	it('is dragged with the pointer, the tree following it', async () => {
		const canvas = await shownCanvas(treeOf(twoNotables));

		canvas.dispatchEvent(new PointerEvent('pointerdown', atPlace(140, 100)));
		canvas.dispatchEvent(new PointerEvent('pointermove', atPlace(150, 110)));
		canvas.dispatchEvent(new PointerEvent('pointermove', atPlace(170, 120)));
		canvas.dispatchEvent(new PointerEvent('pointerup', atPlace(170, 120)));

		await expect
			.poll(() =>
				paintedAt(canvas, [
					[70, 120],
					[270, 120],
					[40, 100]
				])
			)
			.toEqual([true, true, false]);
	});

	it('stays where it is under a pointer that moves without dragging it', async () => {
		const canvas = await shownCanvas(treeOf(twoNotables));
		canvas.dispatchEvent(new PointerEvent('pointerdown', atPlace(140, 100)));
		canvas.dispatchEvent(new PointerEvent('pointerup', atPlace(140, 100)));

		canvas.dispatchEvent(new PointerEvent('pointermove', atPlace(170, 120)));
		// A wheel turned by nothing, which draws the tree again as it is.
		canvas.dispatchEvent(new WheelEvent('wheel', { ...atPlace(0, 0), deltaY: 0 }));
		await new Promise(requestAnimationFrame);

		expect(
			paintedAt(canvas, [
				[40, 100],
				[70, 120]
			])
		).toEqual([true, false]);
	});

	it('is zoomed with the wheel around the pointer, the page not scrolling', async () => {
		const canvas = await shownCanvas(treeOf(twoNotables));
		// A notch up over the left notable: 1.2 times closer, the right one 240 pixels from it.
		const wheel = new WheelEvent('wheel', { ...atPlace(40, 100), deltaY: -100 });

		canvas.dispatchEvent(wheel);

		expect(wheel.defaultPrevented).toBe(true);
		await expect
			.poll(() =>
				paintedAt(canvas, [
					[40, 100],
					[240, 100],
					[279, 100]
				])
			)
			.toEqual([true, false, true]);
	});

	it('draws the tree again in its new size when its box changes, its middle still there', async () => {
		const box = boxOf(280, 200);
		const canvas = await shownCanvas(treeOf(twoNotables), box);

		box.style.width = '480px';

		await expect.poll(() => canvas.width).toBe(Math.round(480 * devicePixelRatio));
		expect(
			paintedAt(canvas, [
				[140, 100],
				[340, 100],
				[40, 100]
			])
		).toEqual([true, true, false]);
	});

	it('draws the art of the game once its sheets have loaded', async () => {
		// Two small passives 200 units apart, as close as the zoom goes: 50 pixels either side of
		// the middle, their frame of 51 pixels wider than their shape of 13 pixels of radius.
		const tree = treeOf(
			[
				{ x: -100, y: 0, kind: 'small', iconIndex: undefined },
				{ x: 100, y: 0, kind: 'small', iconIndex: undefined }
			],
			{ scale: 0.5, icons: [], frames: { PSSkillFrame: { x: 0, y: 0, width: 51, height: 51 } } }
		);

		const canvas = await shownCanvas(tree);

		// In the corner of the frame, outside the shape: the magenta of the sheet of the frames.
		await expect.poll(() => pixelAt(canvas, 90 + 20, 100 + 20)).toEqual([255, 0, 255, 255]);
	});

	it('keeps the shapes of the style when its sheets cannot load, and says so', async () => {
		const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		const tree = {
			...treeOf(twoNotables),
			sheetAddresses: {
				icons: 'data:image/webp;base64,',
				greyedIcons: 'data:image/webp;base64,',
				frames: 'data:image/webp;base64,'
			}
		};

		const canvas = await shownCanvas(tree);

		await expect
			.poll(() => logged.mock.calls.map(([said]) => said))
			.toEqual(['tree: the sheets of the passives could not load']);
		expect(isPaintedAt(canvas, 40, 100)).toBe(true);
	});
});
