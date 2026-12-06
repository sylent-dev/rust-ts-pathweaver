// The canvas of the passive tree in a real browser: framed whole in its box, dragged with the
// pointer, zoomed with the wheel, zoomed by − and + and framed again, gliding or at once, drawn
// again when its box changes, once its art has loaded and at another level, the links of the
// weapon set shown strong, gliding or at once to another.

import { flushSync } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { commands } from 'vitest/browser';
import type { TreeOfTheGame } from '#lib/game-data/game-data.ts';
import type { PlacedPassive } from '#lib/game-data/game-data.test-helper.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { noPassiveAt } from '#lib/page/opened-build.test-helper.ts';
import { shownWeaponSet } from '#lib/page/weapon-set.svelte.ts';
import '#lib/style/tokens.css';
import TreeCanvas from './TreeCanvas.svelte';
import { shownTreeAtLevel } from './tree-at-level.test-helper.svelte.ts';
import type { PassiveOnThePage } from './tree-hover.ts';
import { isPaintedAt, pixelAt, sheetOf, treeOf } from './tree.test-helper.ts';

afterEach(() => {
	unmountEveryComponent();
	shownWeaponSet.show(1);
	document.body.replaceChildren();
});

/**
 * Where the box of the canvas is in the page, away from its corner as the tree is under the
 * bands: a place of the window is not that place of the canvas.
 */
const BOX_LEFT = 30;
const BOX_TOP = 50;

/** The box the canvas fills. */
function boxOf(widthPixels: number, heightPixels: number): HTMLElement {
	const box = document.createElement('div');
	box.style.cssText = `position: absolute; left: ${BOX_LEFT}px; top: ${BOX_TOP}px; width: ${widthPixels}px; height: ${heightPixels}px;`;
	document.body.append(box);
	return box;
}

/** The canvas of a tree in a box of 280 by 200 pixels, once it has drawn its tree. */
async function shownCanvas(tree: TreeOfTheGame, box = boxOf(280, 200)): Promise<HTMLCanvasElement> {
	return (await shownTree(tree, box)).canvas;
}

/** What the canvas last told of the pointer: the passives under it, and the moves of the tree. */
const told: { passivesHovered: (PassiveOnThePage | undefined)[]; treeMoves: number } = {
	passivesHovered: [],
	treeMoves: 0
};

/**
 * The props of the canvas of a tree: every passive it draws, the passives at the level those of
 * `shownTreeAtLevel`, none taken when it mounts, the portrait at this address if any, the weapon
 * set shown that of the page.
 */
function propsOf(tree: TreeOfTheGame, portraitAddress?: string) {
	shownTreeAtLevel.current = noPassiveAt();
	told.passivesHovered = [];
	told.treeMoves = 0;
	return {
		onpassivehover: (passive: PassiveOnThePage | undefined) => told.passivesHovered.push(passive),
		ontreemoved: () => (told.treeMoves += 1),
		tree,
		drawn: tree.drawn,
		portraitAddress,
		get atLevel() {
			return shownTreeAtLevel.current;
		},
		get shownSet() {
			return shownWeaponSet.current;
		}
	};
}

/**
 * The tree of the two notables linked, both taken in set I alone: the middle of their link, at
 * 140 by 100 pixels of its box, in the red of set I.
 */
async function canvasOfALinkOfSetI(): Promise<HTMLCanvasElement> {
	const tree = treeOf(twoNotables);
	const canvas = await shownCanvas({
		...tree,
		drawn: { ...tree.drawn, links: [{ from: 0, to: 1, arc: undefined }] }
	});
	shownTreeAtLevel.current = {
		...noPassiveAt(),
		passives: [
			{ drawnPlace: 0, state: 'taken', weaponSets: 'firstSetAlone' },
			{ drawnPlace: 1, state: 'taken', weaponSets: 'firstSetAlone' }
		]
	};
	// The red of set I (--tree-set-1), the link no longer dimmed.
	await expect.poll(() => pixelAt(canvas, 140, 100).slice(0, 3)).toEqual([239, 68, 68]);
	return canvas;
}

/** The component of the canvas of a tree in a box, and its canvas once it has drawn its tree. */
async function shownTree(tree: TreeOfTheGame, box = boxOf(280, 200)) {
	const component = mountForTest(TreeCanvas, { target: box, props: propsOf(tree) });
	flushSync();
	const canvas = box.querySelector('canvas');
	if (canvas === null) {
		throw new Error('no canvas');
	}
	await expect.poll(() => canvas.width).toBe(Math.round(box.clientWidth * devicePixelRatio));
	return { component, canvas };
}

/** Waits for two frames of the screen, the first to draw what was asked before it. */
async function twoFrames(): Promise<void> {
	await new Promise(requestAnimationFrame);
	await new Promise(requestAnimationFrame);
}

/**
 * Holds every motion asked from now on at its start, for ten seconds unless given another time:
 * the clock it starts on put that far ahead of the frames of the screen.
 */
function holdTheMotions(milliseconds = 10_000): void {
	const now = performance.now.bind(performance);
	vi.spyOn(performance, 'now').mockImplementation(() => now() + milliseconds);
}

/**
 * Two notables 2,000 units apart, which a box of 280 pixels fits at a tenth of a pixel a unit:
 * 40 pixels from its left and right edges, at its mid-height, 4 pixels of radius.
 */
const twoNotables: PlacedPassive[] = [
	{ x: -1000, y: 0, kind: 'notable', iconIndex: undefined },
	{ x: 1000, y: 0, kind: 'notable', iconIndex: undefined }
];

/** Whether the canvas holds something at each of these places of its box. */
function arePaintedAt(canvas: HTMLCanvasElement, places: [x: number, y: number][]): boolean[] {
	return places.map(([x, y]) => isPaintedAt(canvas, x, y));
}

/** An event of the mouse at a place of the canvas, counted from its top left corner. */
function atPlace(x: number, y: number): PointerEventInit {
	return {
		bubbles: true,
		cancelable: true,
		pointerId: 1,
		pointerType: 'mouse',
		button: 0,
		clientX: BOX_LEFT + x,
		clientY: BOX_TOP + y
	};
}

describe('the canvas of the passive tree', () => {
	it('frames the whole tree in its box when it first shows', async () => {
		const canvas = await shownCanvas(treeOf(twoNotables));

		expect(
			arePaintedAt(canvas, [
				[40, 100],
				[240, 100],
				[140, 100],
				[20, 100]
			])
		).toEqual([true, true, false, false]);
	});

	it('takes the pixels of the screen, two a pixel of the page on a screen of that density', async () => {
		vi.spyOn(window, 'devicePixelRatio', 'get').mockReturnValue(2);

		const canvas = await shownCanvas(treeOf(twoNotables));

		expect([canvas.width, canvas.height]).toEqual([560, 400]);
		expect(
			arePaintedAt(canvas, [
				[40, 100],
				[240, 100],
				[140, 100]
			])
		).toEqual([true, true, false]);
	});

	it('frames the passives the build takes at the level or later, not the others', async () => {
		const box = boxOf(280, 200);
		const farAway: PlacedPassive = { x: 9000, y: 0, kind: 'notable', iconIndex: undefined };
		const props = propsOf(treeOf([...twoNotables, farAway]));
		shownTreeAtLevel.current = {
			...noPassiveAt(),
			passives: [
				{ drawnPlace: 0, state: 'taken', weaponSets: 'bothSets' },
				{ drawnPlace: 1, state: 'takenLater', weaponSets: 'bothSets' }
			]
		};
		mountForTest(TreeCanvas, { target: box, props });
		flushSync();
		const canvas = box.querySelector('canvas');
		if (canvas === null) {
			throw new Error('no canvas');
		}

		// The two notables 40 pixels from the edges, as a tree of them alone.
		await expect
			.poll(() =>
				arePaintedAt(canvas, [
					[40, 100],
					[240, 100],
					[140, 100]
				])
			)
			.toEqual([true, true, false]);
	});

	it('waits for a box before it draws, and frames the tree in the first it is given', async () => {
		const box = boxOf(0, 0);
		mountForTest(TreeCanvas, { target: box, props: propsOf(treeOf(twoNotables)) });
		flushSync();
		const canvas = box.querySelector('canvas');
		if (canvas === null) {
			throw new Error('no canvas');
		}
		await new Promise(requestAnimationFrame);
		// The size of a canvas nothing has sized.
		expect([canvas.width, canvas.height]).toEqual([300, 150]);

		box.style.width = '280px';
		box.style.height = '200px';

		await expect.poll(() => canvas.width).toBe(280);
		expect(
			arePaintedAt(canvas, [
				[40, 100],
				[240, 100]
			])
		).toEqual([true, true]);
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
				arePaintedAt(canvas, [
					[70, 120],
					[270, 120],
					[40, 100]
				])
			)
			.toEqual([true, true, false]);
	});

	it('draws once per frame of the screen, however many moves of the pointer it holds', async () => {
		const canvas = await shownCanvas(treeOf(twoNotables));
		const context = canvas.getContext('2d');
		if (context === null) {
			throw new Error('no 2D context in this browser');
		}
		// Each drawing starts by clearing the canvas.
		const clearRect = vi.spyOn(context, 'clearRect');

		canvas.dispatchEvent(new PointerEvent('pointerdown', atPlace(140, 100)));
		canvas.dispatchEvent(new PointerEvent('pointermove', atPlace(150, 110)));
		canvas.dispatchEvent(new PointerEvent('pointermove', atPlace(160, 115)));
		canvas.dispatchEvent(new PointerEvent('pointermove', atPlace(170, 120)));
		await new Promise(requestAnimationFrame);
		await new Promise(requestAnimationFrame);

		expect(clearRect).toHaveBeenCalledTimes(1);
		expect(isPaintedAt(canvas, 70, 120)).toBe(true);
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
			arePaintedAt(canvas, [
				[40, 100],
				[70, 120]
			])
		).toEqual([true, false]);
	});

	it('tells the passive under the pointer in the window, a hand over it, none off it', async () => {
		const canvas = await shownCanvas(treeOf(twoNotables));

		// Within 8 pixels of the right notable, drawn 4 pixels of radius; then away from both.
		canvas.dispatchEvent(new PointerEvent('pointermove', atPlace(245, 100)));
		flushSync();
		const handOverIt = getComputedStyle(canvas).cursor;
		canvas.dispatchEvent(new PointerEvent('pointermove', atPlace(140, 100)));
		flushSync();
		const handAway = getComputedStyle(canvas).cursor;
		canvas.dispatchEvent(new PointerEvent('pointermove', atPlace(40, 100)));
		canvas.dispatchEvent(new PointerEvent('pointerleave', atPlace(0, 100)));
		flushSync();

		expect(told.passivesHovered).toEqual([
			{
				drawnPlace: 1,
				passiveBox: {
					left: BOX_LEFT + 236,
					top: BOX_TOP + 96,
					right: BOX_LEFT + 244,
					bottom: BOX_TOP + 104
				},
				treeBox: { left: BOX_LEFT, top: BOX_TOP, right: BOX_LEFT + 280, bottom: BOX_TOP + 200 }
			},
			undefined,
			expect.objectContaining({ drawnPlace: 0 }),
			undefined
		]);
		expect([handOverIt, handAway]).toEqual(['pointer', 'grab']);
	});

	it('tells no passive while the tree is dragged, and that the tree moves under the pointer', async () => {
		const canvas = await shownCanvas(treeOf(twoNotables));

		canvas.dispatchEvent(new PointerEvent('pointerdown', atPlace(40, 100)));
		canvas.dispatchEvent(new PointerEvent('pointermove', { ...atPlace(50, 100), buttons: 1 }));
		canvas.dispatchEvent(new PointerEvent('pointerup', atPlace(50, 100)));
		canvas.dispatchEvent(new WheelEvent('wheel', { ...atPlace(50, 100), deltaY: -100 }));

		expect([told.passivesHovered, told.treeMoves]).toEqual([[], 2]);
	});

	it('is zoomed with the wheel around the pointer, the page not scrolling', async () => {
		const canvas = await shownCanvas(treeOf(twoNotables));
		// A notch up over the left notable: 1.2 times closer, the right one 240 pixels from it.
		const wheel = new WheelEvent('wheel', { ...atPlace(40, 100), deltaY: -100 });

		canvas.dispatchEvent(wheel);

		expect(wheel.defaultPrevented).toBe(true);
		await expect
			.poll(() =>
				arePaintedAt(canvas, [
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
			arePaintedAt(canvas, [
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

	it('draws the tree again at another level, a passive taken there lit', async () => {
		const canvas = await shownCanvas(treeOf(twoNotables));
		// The left notable, a shape of the style in the colour of the page (--tree-node).
		await expect.poll(() => pixelAt(canvas, 40, 100)).toEqual([12, 17, 27, 255]);

		shownTreeAtLevel.current = {
			...noPassiveAt(),
			passives: [{ drawnPlace: 0, state: 'taken', weaponSets: 'bothSets' }]
		};

		// In the colour of the passives taken (--tree-taken).
		await expect.poll(() => pixelAt(canvas, 40, 100)).toEqual([227, 234, 245, 255]);
		expect(pixelAt(canvas, 240, 100)).toEqual([12, 17, 27, 255]);
	});

	it('draws the portrait of the ascendancy once it has loaded, at 40 % at the centre of the tree', async () => {
		const box = boxOf(280, 200);
		mountForTest(TreeCanvas, {
			target: box,
			props: propsOf(treeOf(twoNotables), sheetOf('#ff8000').toDataURL())
		});
		flushSync();
		const canvas = box.querySelector('canvas');
		if (canvas === null) {
			throw new Error('no canvas');
		}

		// The centre of the tree at the middle of the canvas, 60 pixels above it: inside the disc of
		// 138 pixels, away from the notables.
		await expect.poll(() => pixelAt(canvas, 140, 40)[3]).toBe(102);
	});

	it('draws the tree without the portrait when it cannot load, and says so', async () => {
		const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		const box = boxOf(280, 200);
		mountForTest(TreeCanvas, {
			target: box,
			props: propsOf(treeOf(twoNotables), 'data:image/webp;base64,')
		});
		flushSync();
		const canvas = box.querySelector('canvas');
		if (canvas === null) {
			throw new Error('no canvas');
		}

		await expect
			.poll(() => logged.mock.calls.map(([said]) => said))
			.toEqual(['tree: the portrait of the ascendancy could not load']);
		expect(
			arePaintedAt(canvas, [
				[40, 100],
				[240, 100],
				[140, 40]
			])
		).toEqual([true, true, false]);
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

describe('the zoom of the passive tree by its controls', () => {
	// The two notables at 40 and 240 pixels, at the middle of the canvas, 140, ± 100.

	it('zooms out by 1.4 around the middle at once when the system asks for less motion', async () => {
		await commands.setMotion('reduce');
		const { component, canvas } = await shownTree(treeOf(twoNotables));

		component.zoomByAClick('out');

		// 140 ± 100 / 1.4.
		await expect
			.poll(() =>
				arePaintedAt(canvas, [
					[69, 100],
					[211, 100],
					[40, 100]
				])
			)
			.toEqual([true, true, false]);
	});

	it('zooms in by 1.4, its notables then out of the canvas', async () => {
		await commands.setMotion('reduce');
		const { component, canvas } = await shownTree(treeOf(twoNotables));

		component.zoomByAClick('in');

		// 140 ± 140: at the edges, half drawn.
		await expect
			.poll(() =>
				arePaintedAt(canvas, [
					[1, 100],
					[278, 100],
					[40, 100]
				])
			)
			.toEqual([true, true, false]);
	});

	it('glides to the view of a click, not there at once', async () => {
		holdTheMotions();
		const { component, canvas } = await shownTree(treeOf(twoNotables));

		component.zoomByAClick('out');
		await twoFrames();

		expect(
			arePaintedAt(canvas, [
				[40, 100],
				[69, 100]
			])
		).toEqual([true, false]);
	});

	it('reaches the view of a click once it has glided', async () => {
		const { component, canvas } = await shownTree(treeOf(twoNotables));

		component.zoomByAClick('out');

		await expect
			.poll(() =>
				arePaintedAt(canvas, [
					[69, 100],
					[211, 100],
					[40, 100]
				])
			)
			.toEqual([true, true, false]);
	});

	it('adds up the clicks of a glide, going on from where it was heading', async () => {
		holdTheMotions();
		const { component, canvas } = await shownTree(treeOf(twoNotables));
		component.zoomByAClick('out');
		await twoFrames();
		vi.restoreAllMocks();

		component.zoomByAClick('out');

		// 140 ± 100 / 1.4², where a click from the view of the moment would stop at 1.4.
		await expect
			.poll(() =>
				arePaintedAt(canvas, [
					[89, 100],
					[191, 100],
					[69, 100]
				])
			)
			.toEqual([true, true, false]);
	});

	it('stops a glide where it is when the tree is dragged', async () => {
		holdTheMotions();
		const { component, canvas } = await shownTree(treeOf(twoNotables));
		component.zoomByAClick('out');
		await twoFrames();
		vi.restoreAllMocks();

		canvas.dispatchEvent(new PointerEvent('pointerdown', atPlace(140, 100)));
		canvas.dispatchEvent(new PointerEvent('pointermove', atPlace(150, 100)));
		canvas.dispatchEvent(new PointerEvent('pointerup', atPlace(150, 100)));
		await twoFrames();

		// The notables 10 pixels to the right of where the glide held them, and staying there.
		expect(
			arePaintedAt(canvas, [
				[50, 100],
				[250, 100],
				[79, 100]
			])
		).toEqual([true, true, false]);
	});

	it('stops a glide where it is when the wheel turns', async () => {
		holdTheMotions();
		const { component, canvas } = await shownTree(treeOf(twoNotables));
		component.zoomByAClick('out');
		await twoFrames();
		vi.restoreAllMocks();

		// A notch up over the left notable, the right one then 240 pixels from it, at the edge.
		canvas.dispatchEvent(new WheelEvent('wheel', { ...atPlace(40, 100), deltaY: -100 }));
		await twoFrames();

		// The glide, held at its start, would have put it back at 240.
		expect(
			arePaintedAt(canvas, [
				[40, 100],
				[279, 100],
				[240, 100]
			])
		).toEqual([true, true, false]);
	});

	it('frames the whole tree again, from where it was dragged and zoomed', async () => {
		await commands.setMotion('reduce');
		const { component, canvas } = await shownTree(treeOf(twoNotables));
		canvas.dispatchEvent(new PointerEvent('pointerdown', atPlace(140, 100)));
		canvas.dispatchEvent(new PointerEvent('pointermove', atPlace(170, 120)));
		canvas.dispatchEvent(new PointerEvent('pointerup', atPlace(170, 120)));
		component.zoomByAClick('out');

		component.fit();

		await expect
			.poll(() =>
				arePaintedAt(canvas, [
					[40, 100],
					[240, 100],
					[70, 120]
				])
			)
			.toEqual([true, true, false]);
	});
});

describe('the weapon sets on the canvas of the passive tree', () => {
	it('draws a link of the set shown strong, and at 35 % at once once the other is shown, with less motion', async () => {
		await commands.setMotion('reduce');
		const canvas = await canvasOfALinkOfSetI();
		const [, , , strong = 0] = pixelAt(canvas, 140, 100);

		shownWeaponSet.show(2);
		flushSync();

		await expect.poll(() => (pixelAt(canvas, 140, 100)[3] ?? 0) / strong).toBeCloseTo(0.35, 1);
		await twoFrames();
		expect((pixelAt(canvas, 140, 100)[3] ?? 0) / strong).toBeCloseTo(0.35, 1);
	});

	it('glides the links to the strength of the set shown, never at once with motion', async () => {
		const canvas = await canvasOfALinkOfSetI();
		const [, , , strong = 0] = pixelAt(canvas, 140, 100);
		holdTheMotions(1000);

		shownWeaponSet.show(2);
		flushSync();
		vi.restoreAllMocks();
		await twoFrames();

		// Set I still strong, then drawn again at each frame until the switch ends.
		expect(pixelAt(canvas, 140, 100)[3]).toBe(strong);
		await expect
			.poll(() => (pixelAt(canvas, 140, 100)[3] ?? 0) / strong, { timeout: 3000 })
			.toBeCloseTo(0.35, 1);
	});
});
