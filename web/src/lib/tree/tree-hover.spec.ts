// The passive under the pointer on the canvas of the tree: the nearest within its reach, none
// away from every passive.

import { describe, expect, it } from 'vitest';
import type { DrawnTree } from '#lib/core.ts';
import { passiveOfEveryBuild, type PlacedPassive } from '#lib/game-data/game-data.test-helper.ts';
import type { PassiveSheets } from '#lib/game-data/format.ts';
import { artAtView } from './passive-looks.ts';
import { passiveOnThePage, passiveUnder } from './tree-hover.ts';
import type { TreeView } from './tree-view.ts';

const canvas = { widthPixels: 600, heightPixels: 400 };

/** A tree drawn of these passives, without a link. */
function drawnOf(passives: PlacedPassive[]): DrawnTree {
	return { passives: passives.map(passiveOfEveryBuild), links: [] };
}

/** Sheets without art: every passive is drawn as its shape. */
const SHEETS_WITHOUT_ART: PassiveSheets = { scale: 0.5, icons: [], frames: {} };

/**
 * The place among those drawn of the passive under a place of the canvas, none away from all,
 * none taken and the art of these sheets loaded.
 */
function placeUnder(
	drawn: DrawnTree,
	view: TreeView,
	{ xPixels, yPixels }: { xPixels: number; yPixels: number },
	sheets = SHEETS_WITHOUT_ART
) {
	const passivesDrawn = {
		drawn,
		takenAtLevel: drawn.passives.map(() => undefined),
		art: artAtView(sheets, true, view)
	};
	return passiveUnder(passivesDrawn, view, canvas, { xPixels, yPixels })?.drawnPlace;
}

describe('the passive under the pointer', () => {
	// Close, a small passive is 26 units of radius, 13 pixels; a notable 40, 20 pixels.
	const close: TreeView = { centre: { x: 0, y: 0 }, pixelsPerUnit: 0.5 };
	const drawn = drawnOf([
		{ x: 0, y: 0, kind: 'small', iconIndex: 0 },
		{ x: 100, y: 0, kind: 'notable', iconIndex: 1 }
	]);

	it('is the passive within the radius of its shape, none past it', () => {
		// The small passive at the middle of the canvas (300, 200), the notable 50 pixels right.
		expect([
			placeUnder(drawn, close, { xPixels: 300, yPixels: 200 }),
			placeUnder(drawn, close, { xPixels: 312, yPixels: 200 }),
			placeUnder(drawn, close, { xPixels: 300, yPixels: 214 }),
			placeUnder(drawn, close, { xPixels: 369, yPixels: 200 }),
			placeUnder(drawn, close, { xPixels: 371, yPixels: 200 })
		]).toEqual([0, 0, undefined, 1, undefined]);
	});

	it('is the nearest of two passives whose reaches overlap', () => {
		// The notable 25 pixels right of the small passive: their reaches meet from 305 to 313.
		const nearby = drawnOf([
			{ x: 0, y: 0, kind: 'small', iconIndex: 0 },
			{ x: 50, y: 0, kind: 'notable', iconIndex: 1 }
		]);
		expect([
			placeUnder(nearby, close, { xPixels: 306, yPixels: 200 }),
			placeUnder(nearby, close, { xPixels: 312, yPixels: 200 }),
			placeUnder(nearby, close, { xPixels: 313, yPixels: 200 })
		]).toEqual([0, 0, 1]);
	});

	it('reaches a passive drawn as a dot from 8 pixels around it', () => {
		// From afar, a small passive is 2.6 pixels of radius.
		const far: TreeView = { centre: { x: 0, y: 0 }, pixelsPerUnit: 0.1 };
		const alone = drawnOf([{ x: 0, y: 0, kind: 'small', iconIndex: 0 }]);
		expect([
			placeUnder(alone, far, { xPixels: 308, yPixels: 200 }),
			placeUnder(alone, far, { xPixels: 300, yPixels: 209 })
		]).toEqual([0, undefined]);
	});

	it('reaches a passive within its frame once the art is drawn, about twice its shape', () => {
		// A frame of 51 pixels of the sheets at half a pixel a unit and a scale of 0.5: 51 pixels
		// wide, 25.5 of radius, where the shape is 13.
		const sheets: PassiveSheets = {
			...SHEETS_WITHOUT_ART,
			frames: { PSSkillFrame: { x: 0, y: 0, width: 51, height: 51 } }
		};
		const alone = drawnOf([{ x: 0, y: 0, kind: 'small', iconIndex: 0 }]);
		const twentyPixelsAway = { xPixels: 320, yPixels: 200 };
		expect([
			placeUnder(alone, close, twentyPixelsAway, sheets),
			placeUnder(alone, close, twentyPixelsAway)
		]).toEqual([0, undefined]);
	});

	it('gives where the passive is drawn, which its card lies beside', () => {
		const passivesDrawn = {
			drawn,
			takenAtLevel: drawn.passives.map(() => undefined),
			art: artAtView(SHEETS_WITHOUT_ART, true, close)
		};
		expect(passiveUnder(passivesDrawn, close, canvas, { xPixels: 352, yPixels: 205 })).toEqual({
			drawnPlace: 1,
			centre: { xPixels: 350, yPixels: 200 },
			radiusPixels: 20
		});
	});
});

describe('a passive under the pointer on the page', () => {
	it('is the box of its shape in the window, beside the box of the canvas', () => {
		const canvasBox = { left: 40, top: 100, right: 640, bottom: 500, width: 600 };
		expect(
			passiveOnThePage(
				{ drawnPlace: 3, centre: { xPixels: 350, yPixels: 200 }, radiusPixels: 20 },
				canvasBox
			)
		).toEqual({
			drawnPlace: 3,
			passiveBox: { left: 370, top: 280, right: 410, bottom: 320 },
			treeBox: { left: 40, top: 100, right: 640, bottom: 500 }
		});
	});
});
