// The time a drawing of the passive tree takes (docs/technical-choices.md, Passive tree: the
// simple drawing, without a cached image, unless the application measures worse than the
// mock-up): the tree of the sample build at level 69, where it has passives taken, taken later
// and of both weapon sets, over the portrait of its ascendancy, drawn again and again in a
// canvas of the size of the Overview at 960 pixels, the whole tree in view, the costliest
// drawing, then from as close as the zoom goes. The time is that of the script, as the counter
// of the mock-up counts it (js/tree.js, countFrame): the browser paints after it. Run it in
// Chromium:
//
//     VITE_MEASURE=1 npx vitest --run --project browser tree-drawing-cost --reporter=verbose
//
// Measured on 2026-12-06 (5b3, its review), headless Chromium on the owner's machine, which
// draws a canvas without the graphics card, the mean of 30 drawings, in nine runs:
//
//     the whole tree, at 0.0224 pixel a unit: 13.8 to 15.1 ms in six runs, 31.2 to 33.7 ms in
//         the three others, each the first after a pause
//     from as close as the zoom goes, at 0.5000 pixel a unit: 0.4 to 0.9 ms
//
// Measured again the same day (5c3), the sample at level 69 drawn with its passives lit, faded
// and dimmed and its links in the colours of their sets, in six runs:
//
//     the whole tree: 13.7 to 14.8 ms
//     from as close as the zoom goes: 0.5 to 0.6 ms
//
// Then over the portrait of the Deadeye (520 pixels), after the code review, in six runs:
//
//     the whole tree: 14.5 to 15.6 ms
//     from as close as the zoom goes: 0.6 to 0.8 ms
//
// The same day, in the same browser, the page of the mock-up drew the whole tree of its section
// « The passive tree of the game » (js/tree-game.js) in 15.7 ms of script, at the scale the
// application fits the tree at: on the owner's screen, the mock-up had measured 2 ms a drawing
// and about 100 frames per second with the whole tree in view (2i3 and 2i4, 2026-11-20).
//
// Measured again on 2026-12-07 (5d5), the looks of a passive moved out of the drawing into
// passive-looks.ts, against the commit before in a worktree, in turns, four runs each:
//
//     the whole tree: 13.9 to 16.9 ms before, 14.0 to 14.8 ms after
//
// Measured again on 2026-12-12 (9c), with « energy shield » searched besides: the veil, the
// passives found drawn again and their rings with their glow on a canvas of their own, in three
// runs:
//
//     the whole tree: 15.2 to 15.6 ms, 15.1 to 16.1 ms searched
//     from as close as the zoom goes: 0.7 ms, 0.7 ms searched

import { describe, expect, it } from 'vitest';
import { KeptBuild, readBuildFile } from '#lib/core.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import '#lib/style/tokens.css';
import { loadedImage, loadSheetImages } from './tree-images.ts';
import { takenAtLevelOf } from './taken-at-level.ts';
import { passivesFound } from './passive-search.ts';
import { drawFoundRings, drawTree, type TreeScene } from './tree-drawing.ts';
import { strengthsShowing } from './tree-set-switch.ts';
import { treeInkAt } from './tree-ink.ts';
import { CLOSEST_PIXELS_PER_UNIT, type TreeView, viewFitting } from './tree-view.ts';

/**
 * The room of the tree in the Overview of a window of 960 pixels when the times above were
 * measured, 668 pixels high; 640 since the status bar of 8 bis, not measured again.
 */
const size = { widthPixels: 630, heightPixels: 668 };

/** How many drawings a time is the mean of. */
const DRAWING_COUNT = 30;

/** A level of the sample where it has passives of each look, the four of its sets taken later. */
const LEVEL_OF_EVERY_LOOK = 69;

/**
 * A text the search finds many passives of the sample with, as the mock-up measured it (9a,
 * « energy shield »): its veil, the passives found drawn again and their rings with their glow.
 */
const TEXT_SEARCHED = 'energy shield';

describe.skipIf(import.meta.env.VITE_MEASURE !== '1')('the drawing of the tree of the game', () => {
	it('takes a time measured', { timeout: 60_000 }, async ({ annotate }) => {
		const gameData = await pageGameData.load();
		const { passiveTree } = gameData;
		const portraitAddress = gameData.portrait('Ranger1', 520);
		if (portraitAddress === undefined) {
			throw new Error('no portrait of the Deadeye');
		}
		const canvas = document.createElement('canvas');
		[canvas.width, canvas.height] = [size.widthPixels, size.heightPixels];
		document.body.append(canvas);
		const rings = document.createElement('canvas');
		[rings.width, rings.height] = [size.widthPixels, size.heightPixels];
		document.body.append(rings);
		const context = canvas.getContext('2d');
		const ringsContext = rings.getContext('2d');
		if (context === null || ringsContext === null) {
			throw new Error('no 2D context in this browser');
		}
		const sample = readBuildFile(
			new Uint8Array(await (await fetch('/sample.build')).arrayBuffer())
		);
		if (!(sample instanceof KeptBuild)) {
			throw new Error(`not a build: ${JSON.stringify(sample)}`);
		}
		const drawn = sample.drawnTree(passiveTree.kept);
		const atLevel = sample.treeAt(passiveTree.kept, LEVEL_OF_EVERY_LOOK);
		sample.free();
		const scene: TreeScene = {
			drawn,
			takenAtLevel: takenAtLevelOf(drawn, atLevel),
			sheets: passiveTree.sheets,
			art: await loadSheetImages(passiveTree.sheetAddresses),
			portrait: await loadedImage(portraitAddress),
			ink: treeInkAt(canvas),
			setStrengths: strengthsShowing(1),
			found: undefined
		};
		const scenes: Record<string, TreeScene> = {
			'': scene,
			[`, « ${TEXT_SEARCHED} » searched`]: {
				...scene,
				found: passivesFound(drawn.passives, gameData.passiveText, TEXT_SEARCHED)
			}
		};
		const draw = (drawnScene: TreeScene, view: TreeView) => {
			drawTree(context, drawnScene, view, size);
			drawFoundRings(ringsContext, drawnScene, view, size);
		};
		const whole = viewFitting(drawn.passives, size, 0);
		const views: Record<string, TreeView> = {
			'the whole tree': whole,
			'from as close as the zoom goes': { ...whole, pixelsPerUnit: CLOSEST_PIXELS_PER_UNIT }
		};

		const lines: string[] = [];
		for (const [searched, measuredScene] of Object.entries(scenes)) {
			for (const [name, view] of Object.entries(views)) {
				// A first drawing apart, which decodes the sheets.
				draw(measuredScene, view);
				let spentMs = 0;
				for (let drawing = 0; drawing < DRAWING_COUNT; drawing += 1) {
					// One drawing per frame of the screen, as the canvas of the page draws.
					await new Promise(requestAnimationFrame);
					const start = performance.now();
					draw(measuredScene, view);
					spentMs += performance.now() - start;
				}
				const meanMs = spentMs / DRAWING_COUNT;
				lines.push(
					`${name}${searched}, at ${view.pixelsPerUnit.toFixed(4)} pixel a unit: ${meanMs.toFixed(1)} ms`
				);
			}
		}
		await annotate(lines.join('\n'));
		console.log(lines.join('\n'));
		expect(lines).toHaveLength(Object.keys(scenes).length * Object.keys(views).length);
	});
});
