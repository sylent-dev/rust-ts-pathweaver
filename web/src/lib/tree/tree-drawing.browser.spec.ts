// The passive tree drawn in a real canvas: where its links and its passives leave their ink, and
// which pieces of the sheets it draws from.

import { describe, expect, it, vi } from 'vitest';
import type { DrawnLink, DrawnPassive, LinkArc, PassiveKind } from '#lib/core.ts';
import type { PassiveSheets } from '#lib/game-data/format.ts';
import { passiveOfEveryBuild } from '#lib/game-data/game-data.test-helper.ts';
import {
	drawTree,
	type PassiveShapes,
	type SheetImages,
	type TreeInk,
	type TreeScene
} from './tree-drawing.ts';
import { sheetOf } from './tree.test-helper.ts';
import type { CanvasSize, TreeView } from './tree-view.ts';

const size = { widthPixels: 200, heightPixels: 200 };
/** The centre of the tree at the middle of the canvas, the art at the size of its sheets. */
const fromClose: TreeView = { centre: { x: 0, y: 0 }, pixelsPerUnit: 0.5 };
/** A unit of the tree a tenth of a pixel. */
const fromMidway: TreeView = { centre: { x: 0, y: 0 }, pixelsPerUnit: 0.1 };

/** An ink of three colours no pixel mixes up: the links red, a shape green, its line blue. */
const ink: TreeInk = {
	link: '#ff0000',
	passiveFill: '#00ff00',
	passiveLine: '#0000ff',
	shapes: { small: 'circle', notable: 'circle', keystone: 'diamond', jewelSocket: 'diamond' }
};

/** The sheets of a test: one icon, and the frames of the tree export at places of their own. */
const sheets: PassiveSheets = {
	scale: 0.5,
	icons: [{ x: 10, y: 20, width: 34, height: 34 }],
	frames: {
		PSSkillFrame: { x: 0, y: 0, width: 51, height: 51 },
		NotableFrameUnallocated: { x: 60, y: 0, width: 76, height: 76 },
		NotableFrameAllocated: { x: 140, y: 0, width: 76, height: 76 },
		KeystoneFrameUnallocated: { x: 0, y: 80, width: 109, height: 111 },
		JewelFrameUnallocated: { x: 120, y: 80, width: 76, height: 76 },
		AscendancyStartNode: { x: 200, y: 80, width: 45, height: 45 }
	}
};

/** The sheets as images: the greyed icons yellow, the frames magenta. */
const art: SheetImages = {
	greyedIcons: sheetOf('#ffff00'),
	frames: sheetOf('#ff00ff')
};

function passive(kind: PassiveKind, x: number, y: number, iconIndex?: number): DrawnPassive {
	return passiveOfEveryBuild({ x, y, kind, iconIndex });
}

function link(from: number, to: number, arc?: LinkArc): DrawnLink {
	return { from, to, arc };
}

/** A scene of these passives and links, with the art or before it has loaded. */
function sceneOf(
	passives: DrawnPassive[],
	links: DrawnLink[] = [],
	loadedArt: SheetImages | undefined = undefined
): TreeScene {
	return { tree: { drawn: { passives, links }, sheets }, art: loadedArt, ink };
}

/** A canvas, of the size of the tests unless given another, a pixel of the page a pixel of the canvas. */
function emptyCanvas(canvasSize: CanvasSize = size): CanvasRenderingContext2D {
	const canvas = document.createElement('canvas');
	[canvas.width, canvas.height] = [canvasSize.widthPixels, canvasSize.heightPixels];
	const context = canvas.getContext('2d');
	if (context === null) {
		throw new Error('no 2D context in this browser');
	}
	return context;
}

/** What a pixel of the canvas holds, by the ink that left it. */
type Painted = 'nothing' | 'a link' | 'the fill of a shape' | 'the line of a shape' | 'the art';

/** What the pixel at a place of the canvas holds. */
function paintedAt(context: CanvasRenderingContext2D, x: number, y: number): Painted {
	const [red = 0, green = 0, blue = 0, alpha = 0] = context.getImageData(x, y, 1, 1).data;
	if (alpha < 64) {
		return 'nothing';
	}
	const lit = [red, green, blue].map((channel) => channel > 127);
	switch (lit.join()) {
		case 'true,false,false':
			return 'a link';
		case 'false,true,false':
			return 'the fill of a shape';
		case 'false,false,true':
			return 'the line of a shape';
		default:
			return 'the art';
	}
}

/** The pieces of the sheets a drawing drew, in order: the sheet, then its rectangle and where. */
function drawnPieces(context: CanvasRenderingContext2D, draw: () => void): unknown[][] {
	const drawImage = vi.spyOn(context, 'drawImage');
	draw();
	return drawImage.mock.calls;
}

/** The two ends of a link across the canvas, at its mid-height, 160 pixels apart from midway. */
const ends = [passive('small', -800, 0), passive('small', 800, 0)];

describe('the links of the tree', () => {
	it('draws a straight link along the line between its two passives', () => {
		const context = emptyCanvas();

		drawTree(context, sceneOf(ends, [link(0, 1)]), fromMidway, size);

		expect([
			paintedAt(context, 100, 100),
			paintedAt(context, 60, 100),
			paintedAt(context, 100, 20),
			paintedAt(context, 100, 180)
		]).toEqual(['a link', 'a link', 'nothing', 'nothing']);
	});

	it('draws a curved link along its arc, clockwise on the screen: over its centre here', () => {
		const context = emptyCanvas();
		const overTheCentre: LinkArc = {
			centreX: 0,
			centreY: 0,
			radius: 800,
			startAngle: Math.PI,
			endAngle: 0,
			turnsAnticlockwise: false
		};

		drawTree(context, sceneOf(ends, [link(0, 1, overTheCentre)]), fromMidway, size);

		expect([
			paintedAt(context, 100, 20),
			paintedAt(context, 100, 100),
			paintedAt(context, 100, 180)
		]).toEqual(['a link', 'nothing', 'nothing']);
	});

	it('draws a link that turns anticlockwise on the other side of its centre', () => {
		const context = emptyCanvas();
		const underTheCentre: LinkArc = {
			centreX: 0,
			centreY: 0,
			radius: 800,
			startAngle: Math.PI,
			endAngle: 0,
			turnsAnticlockwise: true
		};

		drawTree(context, sceneOf(ends, [link(0, 1, underTheCentre)]), fromMidway, size);

		expect([
			paintedAt(context, 100, 20),
			paintedAt(context, 100, 100),
			paintedAt(context, 100, 180)
		]).toEqual(['nothing', 'nothing', 'a link']);
	});

	it('draws an arc around a centre away from that of the tree, at the scale of the view', () => {
		const context = emptyCanvas();
		// A quarter of a circle of 400 units around (400, 0), from its left to its top.
		const quarter: LinkArc = {
			centreX: 400,
			centreY: 0,
			radius: 400,
			startAngle: Math.PI,
			endAngle: Math.PI * 1.5,
			turnsAnticlockwise: false
		};
		const quarterEnds = [passive('small', 0, 0), passive('small', 400, -400)];
		const halfway = 40 * Math.SQRT1_2;

		drawTree(context, sceneOf(quarterEnds, [link(0, 1, quarter)]), fromMidway, size);

		expect([
			// The pixel that holds the middle of the arc, 40 pixels from its centre at (140, 100).
			paintedAt(context, Math.floor(140 - halfway), Math.floor(100 - halfway)),
			// The middle of the straight line between the two passives.
			paintedAt(context, 120, 80)
		]).toEqual(['a link', 'nothing']);
	});

	it('draws the passives over the links', () => {
		const context = emptyCanvas();

		drawTree(context, sceneOf(ends, [link(0, 1)]), fromMidway, size);

		// The shape of a small passive, 2.6 pixels of radius here, over the end of its link.
		expect(paintedAt(context, 20, 100)).toBe('the fill of a shape');
	});
});

describe('the passives of the tree, as the shapes of the style', () => {
	it('draws a passive as a dot from afar, never smaller than 1.5 pixels of radius', () => {
		const context = emptyCanvas();
		const fromAfar: TreeView = { centre: { x: 0, y: 0 }, pixelsPerUnit: 0.005 };

		drawTree(context, sceneOf([passive('small', 0, 0, 0)], [], art), fromAfar, size);

		expect([paintedAt(context, 100, 100), paintedAt(context, 104, 100)]).toEqual([
			'the fill of a shape',
			'nothing'
		]);
	});

	it('draws the shapes until the sheets have loaded, each kind at its radius', () => {
		const context = emptyCanvas();

		// A small passive of 26 units, 13 pixels here, and a notable of 40 units, 20 pixels.
		drawTree(
			context,
			sceneOf([passive('small', -100, 0, 0), passive('notable', 100, 0, 0)]),
			fromClose,
			size
		);

		expect([
			paintedAt(context, 50, 100),
			paintedAt(context, 50 + 13, 100),
			paintedAt(context, 50 + 17, 100),
			paintedAt(context, 150 + 17, 100),
			paintedAt(context, 150 + 20, 100)
		]).toEqual([
			'the fill of a shape',
			'the line of a shape',
			'nothing',
			'the fill of a shape',
			'the line of a shape'
		]);
	});

	it('draws a keystone as the diamond of the style, not as a circle of its reach', () => {
		const context = emptyCanvas();

		// 58 units, 29 pixels here: a diamond that reaches 36 pixels along its axes.
		drawTree(context, sceneOf([passive('keystone', 0, 0, 0)]), fromClose, size);

		expect([
			paintedAt(context, 100 + 33, 100),
			paintedAt(context, 100, 100 - 33),
			// Inside a circle of 36 pixels, outside the diamond.
			paintedAt(context, 100 + 22, 100 + 22)
		]).toEqual(['the fill of a shape', 'the fill of a shape', 'nothing']);
	});

	it('draws each kind in the shape the style gives it, a start as a notable', () => {
		// Each kind with a place on its axis past the radius of its circle and inside the reach of
		// its diamond, from close: painted when its shape is the diamond, and only then.
		const kinds: [kind: PassiveKind, pixelsFromItsCentre: number][] = [
			['small', 15],
			['attribute', 15],
			['notable', 23],
			['keystone', 33],
			['jewelSocket', 22],
			['classStart', 30],
			['ascendancyStart', 30]
		];
		const shapeNames = ['small', 'notable', 'keystone', 'jewelSocket'] as const;
		/** The shapes of the style that make a kind a diamond, each tried as the only diamond. */
		const shapesThatMakeADiamondOf = (kind: PassiveKind, pixelsFromItsCentre: number) =>
			shapeNames.filter((onlyDiamond) => {
				const shapes: PassiveShapes = {
					small: 'circle',
					notable: 'circle',
					keystone: 'circle',
					jewelSocket: 'circle',
					[onlyDiamond]: 'diamond'
				};
				const context = emptyCanvas();
				const scene = { ...sceneOf([passive(kind, 0, 0)]), ink: { ...ink, shapes } };
				drawTree(context, scene, fromClose, size);
				return paintedAt(context, 100 + pixelsFromItsCentre, 100) !== 'nothing';
			});

		expect(
			kinds.map(([kind, pixelsFromItsCentre]) => [
				kind,
				shapesThatMakeADiamondOf(kind, pixelsFromItsCentre)
			])
		).toEqual([
			['small', ['small']],
			['attribute', ['small']],
			['notable', ['notable']],
			['keystone', ['keystone']],
			['jewelSocket', ['jewelSocket']],
			['classStart', ['notable']],
			['ascendancyStart', ['notable']]
		]);
	});

	it('draws the start of a class as a notable of 52 units at every zoom, without art', () => {
		const context = emptyCanvas();

		const pieces = drawnPieces(context, () => {
			drawTree(context, sceneOf([passive('classStart', 0, 0)], [], art), fromClose, size);
		});

		expect(pieces).toEqual([]);
		expect([paintedAt(context, 100 + 22, 100), paintedAt(context, 100 + 26, 100)]).toEqual([
			'the fill of a shape',
			'the line of a shape'
		]);
	});
});

describe('the passives of the tree, with the art of the game', () => {
	it('draws the greyed icon of a passive then its frame over it, both around its place', () => {
		const context = emptyCanvas();

		const pieces = drawnPieces(context, () => {
			drawTree(context, sceneOf([passive('small', 40, -20, 0)], [], art), fromClose, size);
		});

		// The passive at (120, 90) of the canvas, a pixel of the sheets a pixel of the canvas.
		expect(pieces).toEqual([
			[art.greyedIcons, 10, 20, 34, 34, 120 - 17, 90 - 17, 34, 34],
			[art.frames, 0, 0, 51, 51, 120 - 25.5, 90 - 25.5, 51, 51]
		]);
		expect([paintedAt(context, 120, 90), paintedAt(context, 120 + 30, 90)]).toEqual([
			'the art',
			'nothing'
		]);
	});

	it('draws the art at the scale of the view over that of the sheets', () => {
		const context = emptyCanvas();
		const twiceAsFar: TreeView = { centre: { x: 0, y: 0 }, pixelsPerUnit: 0.25 };

		const pieces = drawnPieces(context, () => {
			drawTree(context, sceneOf([passive('small', 0, 0, 0)], [], art), twiceAsFar, size);
		});

		expect(pieces).toEqual([
			[art.greyedIcons, 10, 20, 34, 34, 100 - 8.5, 100 - 8.5, 17, 17],
			[art.frames, 0, 0, 51, 51, 100 - 12.75, 100 - 12.75, 25.5, 25.5]
		]);
	});

	it('draws each kind in its frame of a passive that is not taken', () => {
		const context = emptyCanvas();
		const kinds: PassiveKind[] = [
			'small',
			'attribute',
			'notable',
			'keystone',
			'jewelSocket',
			'ascendancyStart'
		];

		const pieces = drawnPieces(context, () => {
			drawTree(
				context,
				sceneOf(
					kinds.map((kind) => passive(kind, 0, 0)),
					[],
					art
				),
				fromClose,
				size
			);
		});

		// Without an icon, a passive is its frame alone: where each frame is in its sheet.
		expect(pieces.map(([sheet, x, y]) => [sheet === art.frames, x, y])).toEqual([
			[true, 0, 0],
			[true, 0, 0],
			[true, 60, 0],
			[true, 0, 80],
			[true, 120, 80],
			[true, 200, 80]
		]);
	});

	it('draws the art as soon as the frame of a small passive is 2 pixels wide, the shapes before', () => {
		const piecesAt = (pixelsPerUnit: number): number => {
			const context = emptyCanvas();
			const view: TreeView = { centre: { x: 0, y: 0 }, pixelsPerUnit };
			return drawnPieces(context, () => {
				drawTree(context, sceneOf([passive('notable', 0, 0, 0)], [], art), view, size);
			}).length;
		};

		// A frame of 51 pixels in sheets at half the scale of the tree: 2 pixels wide at 2 / 102.
		expect([piecesAt(2 / 102), piecesAt(1.99 / 102)]).toEqual([2, 0]);
	});

	it('draws nothing of a passive past the edges of the canvas by more than 60 pixels', () => {
		const context = emptyCanvas();
		// From close, a pixel is two units: 61 pixels left of the canvas, then 59, then above it
		// and below it alike.
		const passives = [
			passive('small', -322, 0),
			passive('small', -318, 0),
			passive('small', 0, -322),
			passive('small', 0, 322),
			passive('small', 322, 0)
		];

		const pieces = drawnPieces(context, () => {
			drawTree(context, sceneOf(passives, [], art), fromClose, size);
		});

		expect(pieces.map(([, , , , , x, y]) => [x, y])).toEqual([[-59 - 25.5, 100 - 25.5]]);
	});

	it('counts the edges of a canvas wider than high each by its own side', () => {
		const wide = { widthPixels: 200, heightPixels: 120 };
		const context = emptyCanvas(wide);
		// From close, around the middle at (100, 60): 61 pixels under the bottom edge, which is
		// inside the reach of the right one, then 59 pixels right of the right edge, which is
		// outside the reach of the bottom one.
		const passives = [passive('small', 0, 242), passive('small', 318, 0)];

		const pieces = drawnPieces(context, () => {
			drawTree(context, sceneOf(passives, [], art), fromClose, wide);
		});

		expect(pieces.map(([, , , , , x, y]) => [x, y])).toEqual([[259 - 25.5, 60 - 25.5]]);
	});

	it('clears what the canvas held before it draws', () => {
		const context = emptyCanvas();
		drawTree(context, sceneOf([passive('small', 0, 0)]), fromClose, size);

		drawTree(context, sceneOf([]), fromClose, size);

		expect(paintedAt(context, 100, 100)).toBe('nothing');
	});
});
