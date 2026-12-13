// The passive tree of a build drawn in a real canvas: where its links and its passives leave
// their ink, in which colour after the way the build takes them, and which pieces of the sheets
// it draws from.

import { describe, expect, it, vi } from 'vitest';
import type {
	DrawnLink,
	DrawnPassive,
	LinkArc,
	PassiveAtLevel,
	PassiveKind,
	TakenIn,
	TakenState
} from '#lib/core.ts';
import type { PassiveSheets } from '#lib/game-data/format.ts';
import { passiveOfEveryBuild } from '#lib/game-data/game-data.test-helper.ts';
import type { TakenAtLevel } from './taken-at-level.ts';
import { drawFoundRings, drawTree, type TreeScene } from './tree-drawing.ts';
import type { SheetImages } from './tree-images.ts';
import type { PassiveShapes, TreeInk } from './tree-ink.ts';
import { type SetStrengths, strengthsShowing } from './tree-set-switch.ts';
import { sheetOf } from './tree.test-helper.ts';
import type { CanvasSize, TreeView } from './tree-view.ts';

const size = { widthPixels: 200, heightPixels: 200 };
/** The centre of the tree at the middle of the canvas, the art at the size of its sheets. */
const fromClose: TreeView = { centre: { x: 0, y: 0 }, pixelsPerUnit: 0.5 };
/** A unit of the tree a tenth of a pixel. */
const fromMidway: TreeView = { centre: { x: 0, y: 0 }, pixelsPerUnit: 0.1 };

/** The inks and the sheets of the tests, by what they paint. */
const INKS = [
	'a dimmed link',
	'a faded link',
	'a lit link',
	'set I',
	'set II',
	'the fill of a shape',
	'the line of a shape',
	'the line of a faded shape',
	'a lit shape',
	'an icon in colour',
	'a greyed icon',
	'a frame',
	'a new ring',
	'the portrait',
	'the veil',
	'a found ring'
] as const;

/** What a pixel of the canvas holds, by the ink or the sheet that left it. */
type Painted = 'nothing' | (typeof INKS)[number];

/** The colour of each ink and sheet of the tests, none mixed up with another. */
const COLOURS: Readonly<Record<(typeof INKS)[number], string>> = {
	'a dimmed link': '#ff0000',
	'a faded link': '#ff8000',
	'a lit link': '#ffffff',
	'set I': '#804000',
	'set II': '#008040',
	'the fill of a shape': '#00ff00',
	'the line of a shape': '#0000ff',
	'the line of a faded shape': '#000080',
	'a lit shape': '#808080',
	'an icon in colour': '#00ffff',
	'a greyed icon': '#ffff00',
	'a frame': '#ff00ff',
	'a new ring': '#8000c0',
	'the portrait': '#408000',
	'the veil': '#c0c000',
	'a found ring': '#00c0c0'
};

/** The ink of the tests, a link taken 2 pixels wide, so that it fills the pixels it crosses. */
const ink: TreeInk = {
	links: {
		dimmed: COLOURS['a dimmed link'],
		faded: COLOURS['a faded link'],
		lit: COLOURS['a lit link'],
		litWidthPixels: 2,
		firstSet: COLOURS['set I'],
		secondSet: COLOURS['set II'],
		fadedSetStrength: 0.6
	},
	passives: {
		fill: COLOURS['the fill of a shape'],
		line: COLOURS['the line of a shape'],
		fadedLine: COLOURS['the line of a faded shape'],
		lit: COLOURS['a lit shape']
	},
	newRing: COLOURS['a new ring'],
	// A ring found 2 pixels wide without a glow, so that it fills the pixels it crosses alone.
	found: {
		veil: COLOURS['the veil'],
		veilStrength: 1,
		ring: COLOURS['a found ring'],
		ringWidthPixels: 2,
		ringGlowPixels: 0
	},
	shapes: { small: 'circle', notable: 'circle', keystone: 'diamond', jewelSocket: 'diamond' }
};

/** The sheets of a test: one icon, and the frames of the tree export at places of their own. */
const sheets: PassiveSheets = {
	scale: 0.5,
	icons: [{ x: 10, y: 20, width: 34, height: 34 }],
	frames: {
		PSSkillFrame: { x: 0, y: 0, width: 51, height: 51 },
		PSSkillFrameActive: { x: 0, y: 200, width: 51, height: 51 },
		NotableFrameUnallocated: { x: 60, y: 0, width: 76, height: 76 },
		NotableFrameAllocated: { x: 140, y: 0, width: 76, height: 76 },
		KeystoneFrameUnallocated: { x: 0, y: 80, width: 109, height: 111 },
		JewelFrameUnallocated: { x: 120, y: 80, width: 76, height: 76 },
		AscendancyStartNode: { x: 200, y: 80, width: 45, height: 45 },
		AscendancyFrameNotableAllocated: { x: 60, y: 200, width: 82, height: 82 }
	}
};

/** The sheets as images, each of one colour. */
const art: SheetImages = {
	icons: sheetOf(COLOURS['an icon in colour']),
	greyedIcons: sheetOf(COLOURS['a greyed icon']),
	frames: sheetOf(COLOURS['a frame'])
};

function passive(kind: PassiveKind, x: number, y: number, iconIndex?: number): DrawnPassive {
	return passiveOfEveryBuild({ x, y, kind, iconIndex });
}

function link(from: number, to: number, arc?: LinkArc): DrawnLink {
	return { from, to, arc };
}

/** A passive the build takes so, in these weapon sets. */
function takenAs(state: TakenState, weaponSets: TakenIn = 'bothSets'): PassiveAtLevel {
	return { drawnPlace: 0, state, weaponSets, heldSince: state === 'takenLater' ? undefined : 1 };
}

/**
 * What a scene holds beside its passives: none of them taken, without art nor portrait, set I
 * shown, unless given.
 */
interface SceneParts {
	links?: DrawnLink[];
	loadedArt?: SheetImages;
	takenAtLevel?: TakenAtLevel;
	portrait?: CanvasImageSource;
	setStrengths?: SetStrengths;
	found?: ReadonlySet<number>;
}

/** A scene of these passives and links, with the art or before it has loaded. */
function sceneOf(
	passives: DrawnPassive[],
	{
		links = [],
		loadedArt,
		takenAtLevel = [],
		portrait,
		setStrengths = strengthsShowing(1),
		found
	}: SceneParts = {}
): TreeScene {
	return {
		drawn: { passives, links },
		takenAtLevel,
		sheets,
		art: loadedArt,
		portrait,
		ink,
		setStrengths,
		found
	};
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

/** The red, the green and the blue of a colour written `#rrggbb`. */
function channelsOf(colour: string): number[] {
	return [1, 3, 5].map((start) => Number.parseInt(colour.slice(start, start + 2), 16));
}

/**
 * What the pixel at a place of the canvas holds: the ink or the sheet of the nearest colour, its
 * opacity aside, since the canvas gives a colour drawn see-through as it is.
 */
function paintedAt(context: CanvasRenderingContext2D, x: number, y: number): Painted {
	const [red = 0, green = 0, blue = 0, alpha = 0] = context.getImageData(x, y, 1, 1).data;
	if (alpha < 64) {
		return 'nothing';
	}
	const distanceTo = (colour: string): number =>
		channelsOf(colour).reduce(
			(sum, channel, index) => sum + (channel - ([red, green, blue][index] ?? 0)) ** 2,
			0
		);
	const [nearest = 'nothing'] = [...INKS].sort(
		(first, second) => distanceTo(COLOURS[first]) - distanceTo(COLOURS[second])
	);
	return nearest;
}

/** The opacity of the pixel at a place of the canvas, in hundredths. */
function opacityAt(context: CanvasRenderingContext2D, x: number, y: number): number {
	const [, , , alpha = 0] = context.getImageData(x, y, 1, 1).data;
	return Math.round((alpha / 255) * 100);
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

		drawTree(context, sceneOf(ends, { links: [link(0, 1)] }), fromMidway, size);

		expect([
			paintedAt(context, 100, 100),
			paintedAt(context, 60, 100),
			paintedAt(context, 100, 20),
			paintedAt(context, 100, 180)
		]).toEqual(['a dimmed link', 'a dimmed link', 'nothing', 'nothing']);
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

		drawTree(context, sceneOf(ends, { links: [link(0, 1, overTheCentre)] }), fromMidway, size);

		expect([
			paintedAt(context, 100, 20),
			paintedAt(context, 100, 100),
			paintedAt(context, 100, 180)
		]).toEqual(['a dimmed link', 'nothing', 'nothing']);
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

		drawTree(context, sceneOf(ends, { links: [link(0, 1, underTheCentre)] }), fromMidway, size);

		expect([
			paintedAt(context, 100, 20),
			paintedAt(context, 100, 100),
			paintedAt(context, 100, 180)
		]).toEqual(['nothing', 'nothing', 'a dimmed link']);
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

		drawTree(context, sceneOf(quarterEnds, { links: [link(0, 1, quarter)] }), fromMidway, size);

		expect([
			// The pixel that holds the middle of the arc, 40 pixels from its centre at (140, 100).
			paintedAt(context, Math.floor(140 - halfway), Math.floor(100 - halfway)),
			// The middle of the straight line between the two passives.
			paintedAt(context, 120, 80)
		]).toEqual(['a dimmed link', 'nothing']);
	});

	it('draws the passives over the links', () => {
		const context = emptyCanvas();

		drawTree(context, sceneOf(ends, { links: [link(0, 1)] }), fromMidway, size);

		// The shape of a small passive, 2.6 pixels of radius here, over the end of its link.
		expect(paintedAt(context, 20, 100)).toBe('the fill of a shape');
	});
});

/**
 * Pairs of passives across the canvas from midway, each pair linked, the first at a height of
 * 30.5 pixels, then 40 pixels lower each: a link a pixel wide fills the row of pixels it is on.
 */
function linkedPairs(count: number): { passives: DrawnPassive[]; links: DrawnLink[] } {
	const passives = Array.from({ length: count }, (_, pair) => {
		const y = (30.5 + pair * 40 - 100) * 10;
		return [passive('small', -800, y), passive('small', 800, y)];
	}).flat();
	const links = Array.from({ length: count }, (_, pair) => link(pair * 2, pair * 2 + 1));
	return { passives, links };
}

/** What the middle of each link of `linkedPairs` holds, and its opacity. */
function middlesOfLinks(context: CanvasRenderingContext2D, count: number): [Painted, number][] {
	return Array.from({ length: count }, (_, pair) => {
		const y = 30 + pair * 40;
		return [paintedAt(context, 100, y), opacityAt(context, 100, y)];
	});
}

describe('the links of the tree of a build at a level', () => {
	it('draws a link as the weaker of its two passives: lit between two taken, faded beside one taken later, dimmed beside one not taken', () => {
		const context = emptyCanvas();
		const { passives, links } = linkedPairs(4);
		const takenAtLevel = [
			takenAs('taken'),
			takenAs('newlyTaken'),
			takenAs('taken'),
			takenAs('takenLater'),
			takenAs('takenLater'),
			takenAs('takenLater'),
			takenAs('taken'),
			undefined
		];

		drawTree(context, sceneOf(passives, { links, takenAtLevel }), fromMidway, size);

		expect(middlesOfLinks(context, 4)).toEqual([
			['a lit link', 100],
			['a faded link', 100],
			['a faded link', 100],
			['a dimmed link', 100]
		]);
	});

	it('draws a link taken of one weapon set alone in its colour, at the strength of its set, one of set I and set II shared', () => {
		const context = emptyCanvas();
		const { passives, links } = linkedPairs(4);
		const takenAtLevel = [
			takenAs('taken', 'firstSetAlone'),
			takenAs('taken', 'firstSetAlone'),
			takenAs('taken', 'bothSets'),
			takenAs('taken', 'secondSetAlone'),
			takenAs('taken', 'firstSetAlone'),
			takenAs('taken', 'secondSetAlone'),
			takenAs('taken', 'bothSets'),
			takenAs('taken', 'bothSets')
		];

		const setStrengths = { firstSet: 0.5, secondSet: 0.8 };
		drawTree(context, sceneOf(passives, { links, takenAtLevel, setStrengths }), fromMidway, size);

		expect(middlesOfLinks(context, 4)).toEqual([
			['set I', 50],
			['set II', 80],
			['a lit link', 100],
			['a lit link', 100]
		]);
	});

	it('draws a link taken later of one weapon set alone in its colour, at the strength of the style', () => {
		const context = emptyCanvas();
		const { passives, links } = linkedPairs(3);
		const takenAtLevel = [
			takenAs('takenLater', 'firstSetAlone'),
			takenAs('taken', 'bothSets'),
			takenAs('takenLater', 'secondSetAlone'),
			takenAs('takenLater', 'secondSetAlone'),
			takenAs('takenLater', 'firstSetAlone'),
			takenAs('takenLater', 'secondSetAlone')
		];

		drawTree(context, sceneOf(passives, { links, takenAtLevel }), fromMidway, size);

		expect(middlesOfLinks(context, 3)).toEqual([
			['set I', 60],
			['set II', 60],
			['a faded link', 100]
		]);
	});
});

describe('the passives of the tree, as the shapes of the style', () => {
	it('draws a passive as a dot from afar, never smaller than 1.5 pixels of radius', () => {
		const context = emptyCanvas();
		const fromAfar: TreeView = { centre: { x: 0, y: 0 }, pixelsPerUnit: 0.005 };

		// At the middle of the pixel (100, 100), which its fill alone covers, its line around it.
		const passiveAtAPixel = passive('small', 100, 100, 0);

		drawTree(context, sceneOf([passiveAtAPixel], { loadedArt: art }), fromAfar, size);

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
			drawTree(
				context,
				sceneOf([passive('classStart', 0, 0)], { loadedArt: art }),
				fromClose,
				size
			);
		});

		expect(pieces).toEqual([]);
		expect([paintedAt(context, 100 + 22, 100), paintedAt(context, 100 + 26, 100)]).toEqual([
			'the fill of a shape',
			'the line of a shape'
		]);
	});
});

describe('the passives of the tree of a build at a level, as the shapes of the style', () => {
	it('fills a passive taken in the colour of the passives taken, and lines one taken later in the faded colour', () => {
		const context = emptyCanvas();
		// Small passives of 13 pixels here, at 25, 75, 125 and 175 pixels of the canvas.
		const passives = [-150, -50, 50, 150].map((x) => passive('small', x, 0));
		const takenAtLevel = [
			takenAs('taken'),
			takenAs('newlyTaken'),
			takenAs('takenLater'),
			undefined
		];

		drawTree(context, sceneOf(passives, { takenAtLevel }), fromClose, size);

		expect(
			[25, 75, 125, 175].map((x) => [paintedAt(context, x, 100), paintedAt(context, x + 13, 100)])
		).toEqual([
			['a lit shape', 'a lit shape'],
			['a lit shape', 'a lit shape'],
			['the fill of a shape', 'the line of a faded shape'],
			['the fill of a shape', 'the line of a shape']
		]);
	});
});

describe('what is new at the level, and the portrait of the ascendancy', () => {
	it('rings a passive new at the level 5 pixels past its shape, never one taken before', () => {
		const context = emptyCanvas();
		// Small passives of 13 pixels here, at 50 and 150 pixels of the canvas.
		const passives = [passive('small', -100, 0), passive('small', 100, 0)];
		const takenAtLevel = [takenAs('newlyTaken'), takenAs('taken')];

		drawTree(context, sceneOf(passives, { takenAtLevel }), fromClose, size);

		expect([
			paintedAt(context, 50 + 18, 100),
			paintedAt(context, 50, 100 - 18),
			paintedAt(context, 50 + 15, 100),
			paintedAt(context, 150 + 18, 100)
		]).toEqual(['a new ring', 'a new ring', 'nothing', 'nothing']);
	});

	it('rings a passive new at the level 5 pixels past its frame, once the art is drawn', () => {
		const context = emptyCanvas();
		// Its frame of a passive taken, 51 pixels wide, around (100, 100).
		const takenAtLevel = [takenAs('newlyTaken')];

		drawTree(
			context,
			sceneOf([passive('small', 0, 0)], { loadedArt: art, takenAtLevel }),
			fromClose,
			size
		);

		expect([paintedAt(context, 100 + 30, 100), paintedAt(context, 100 + 20, 100)]).toEqual([
			'a new ring',
			'a frame'
		]);
	});

	it('draws the portrait of the ascendancy in a disc of 1,380 units at the centre, at 40 %, under the links', () => {
		const context = emptyCanvas();
		// A twentieth of a pixel a unit: a disc of 69 pixels around (100, 100), and a link along the
		// row of pixels 100.
		const fromFurther: TreeView = { centre: { x: 0, y: 0 }, pixelsPerUnit: 0.05 };
		const passives = [passive('small', -1800, 10), passive('small', 1800, 10)];
		const portrait = sheetOf(COLOURS['the portrait']);

		drawTree(context, sceneOf(passives, { links: [link(0, 1)], portrait }), fromFurther, size);

		const at = (x: number, y: number): [Painted, number] => [
			paintedAt(context, x, y),
			opacityAt(context, x, y)
		];
		expect([at(100, 100), at(100, 130), at(100, 160), at(147, 147), at(150, 150)]).toEqual([
			['a dimmed link', 100],
			['the portrait', 40],
			['the portrait', 40],
			['the portrait', 40],
			['nothing', 0]
		]);
	});
});

describe('the passives of the tree, with the art of the game', () => {
	it('draws the greyed icon of a passive then its frame over it, both around its place', () => {
		const context = emptyCanvas();

		const pieces = drawnPieces(context, () => {
			drawTree(
				context,
				sceneOf([passive('small', 40, -20, 0)], { loadedArt: art }),
				fromClose,
				size
			);
		});

		// The passive at (120, 90) of the canvas, a pixel of the sheets a pixel of the canvas.
		expect(pieces).toEqual([
			[art.greyedIcons, 10, 20, 34, 34, 120 - 17, 90 - 17, 34, 34],
			[art.frames, 0, 0, 51, 51, 120 - 25.5, 90 - 25.5, 51, 51]
		]);
		expect([paintedAt(context, 120, 90), paintedAt(context, 120 + 30, 90)]).toEqual([
			'a frame',
			'nothing'
		]);
	});

	it('draws the art at the scale of the view over that of the sheets', () => {
		const context = emptyCanvas();
		const twiceAsFar: TreeView = { centre: { x: 0, y: 0 }, pixelsPerUnit: 0.25 };

		const pieces = drawnPieces(context, () => {
			drawTree(context, sceneOf([passive('small', 0, 0, 0)], { loadedArt: art }), twiceAsFar, size);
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
					{ loadedArt: art }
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

	it('draws a passive taken in its icon in colour and its frame of a passive taken, one taken later as one not taken', () => {
		const context = emptyCanvas();
		const passives = [passive('notable', 0, 0, 0), passive('small', 0, 0, 0)];
		const takenAtLevel = [takenAs('taken'), takenAs('takenLater')];

		const pieces = drawnPieces(context, () => {
			drawTree(context, sceneOf(passives, { loadedArt: art, takenAtLevel }), fromClose, size);
		});

		expect(pieces.map(([sheet, x, y]) => [sheet, x, y])).toEqual([
			[art.icons, 10, 20],
			[art.frames, 140, 0],
			[art.greyedIcons, 10, 20],
			[art.frames, 0, 0]
		]);
	});

	it('draws a passive of the ascendancy of the build in its own frame', () => {
		const context = emptyCanvas();
		const ofTheAscendancy: DrawnPassive = { ...passive('notable', 0, 0), offer: 'itsAscendancy' };

		const pieces = drawnPieces(context, () => {
			drawTree(
				context,
				sceneOf([ofTheAscendancy], { loadedArt: art, takenAtLevel: [takenAs('taken')] }),
				fromClose,
				size
			);
		});

		expect(pieces.map(([sheet, x, y]) => [sheet, x, y])).toEqual([[art.frames, 60, 200]]);
	});

	it('draws the art as soon as the frame of a small passive is 2 pixels wide, the shapes before', () => {
		const piecesAt = (pixelsPerUnit: number): number => {
			const context = emptyCanvas();
			const view: TreeView = { centre: { x: 0, y: 0 }, pixelsPerUnit };
			return drawnPieces(context, () => {
				drawTree(context, sceneOf([passive('notable', 0, 0, 0)], { loadedArt: art }), view, size);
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
			drawTree(context, sceneOf(passives, { loadedArt: art }), fromClose, size);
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
			drawTree(context, sceneOf(passives, { loadedArt: art }), fromClose, wide);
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

describe('the passives a search finds', () => {
	it('lays no veil while the page searches nothing, and one over the whole canvas for a search that finds nothing', () => {
		const [searchingNothing, findingNothing] = [undefined, new Set<number>()].map((found) => {
			const context = emptyCanvas();
			drawTree(context, sceneOf(ends, { links: [link(0, 1)], found }), fromMidway, size);
			return [paintedAt(context, 5, 5), paintedAt(context, 20, 100)];
		});

		expect(searchingNothing).toEqual(['nothing', 'the fill of a shape']);
		expect(findingNothing).toEqual(['the veil', 'the veil']);
	});

	it('draws the passives found over the veil, without their links, the others under it', () => {
		const context = emptyCanvas();

		drawTree(
			context,
			sceneOf(ends, { links: [link(0, 1)], found: new Set([0]) }),
			fromMidway,
			size
		);

		// The left end at 20 pixels of the canvas, the right one at 180, their link between them.
		expect([20, 100, 180].map((x) => paintedAt(context, x, 100))).toEqual([
			'the fill of a shape',
			'the veil',
			'the veil'
		]);
	});

	it('draws each passive once, found or not, from as many pieces of the sheets as without a search', () => {
		const scene = sceneOf([passive('small', -100, 0, 0), passive('small', 100, 0, 0)], {
			loadedArt: art
		});

		const [without, searched] = [undefined, new Set([0])].map((found) => {
			const context = emptyCanvas();
			return drawnPieces(context, () => drawTree(context, { ...scene, found }, fromClose, size))
				.length;
		});

		// An icon and a frame for each of the two passives.
		expect([without, searched]).toEqual([4, 4]);
	});

	it('draws a passive found in its state at the level, ringed when new there', () => {
		const context = emptyCanvas();
		// Small passives of 13 pixels here, at 50 and 150 pixels of the canvas.
		const passives = [passive('small', -100, 0), passive('small', 100, 0)];
		const takenAtLevel = [takenAs('newlyTaken'), takenAs('takenLater')];

		drawTree(context, sceneOf(passives, { takenAtLevel, found: new Set([0, 1]) }), fromClose, size);

		expect([
			paintedAt(context, 50, 100),
			paintedAt(context, 50 + 18, 100),
			paintedAt(context, 150, 100)
		]).toEqual(['a lit shape', 'a new ring', 'the fill of a shape']);
	});
});

describe('the rings of the passives a search finds', () => {
	// Small passives of 13 pixels here, at 25, 75, 125 and 175 pixels of the canvas.
	const passives = [-150, -50, 50, 150].map((x) => passive('small', x, 0));
	const takenAtLevel = [takenAs('taken'), takenAs('takenLater'), undefined, takenAs('taken')];

	/** What each passive holds 16 pixels right of its centre: its ring or nothing. */
	const ringsAround = (context: CanvasRenderingContext2D) =>
		[25, 75, 125, 175].map((x) => paintedAt(context, x + 16, 100));

	it('rings the passives found the build takes, now or later, 1.5 pixels past their edge, never another', () => {
		const context = emptyCanvas();

		drawFoundRings(
			context,
			sceneOf(passives, { takenAtLevel, found: new Set([0, 1, 2]) }),
			fromClose,
			size
		);

		expect(ringsAround(context)).toEqual(['a found ring', 'a found ring', 'nothing', 'nothing']);
		// Inside the ring, the passive is the canvas of the tree's alone.
		expect(paintedAt(context, 25, 100)).toBe('nothing');
	});

	it('draws nothing while the page searches nothing, what it held cleared', () => {
		const context = emptyCanvas();
		drawFoundRings(
			context,
			sceneOf(passives, { takenAtLevel, found: new Set([0]) }),
			fromClose,
			size
		);

		drawFoundRings(context, sceneOf(passives, { takenAtLevel }), fromClose, size);

		expect(ringsAround(context)).toEqual(['nothing', 'nothing', 'nothing', 'nothing']);
	});

	it('rings a passive found around its frame, once the art is drawn', () => {
		const context = emptyCanvas();

		drawFoundRings(
			context,
			sceneOf([passive('small', 0, 0)], {
				loadedArt: art,
				takenAtLevel: [takenAs('taken')],
				found: new Set([0])
			}),
			fromClose,
			size
		);

		// Its frame 51 pixels wide around (100, 100): the ring 25.5 + 1.5 + 2 pixels from its centre.
		expect([paintedAt(context, 100 + 29, 100), paintedAt(context, 100 + 20, 100)]).toEqual([
			'a found ring',
			'nothing'
		]);
	});
});
