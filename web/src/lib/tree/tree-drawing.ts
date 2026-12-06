// The drawing of the passive tree in a canvas (specs.md, Passive tree), from js/tree-game.js of
// the mock-up: the links as the core gives them, straight or along their arc, then the passives,
// with the icons and the frames of the game once a frame is wide enough to be seen, as the
// shapes of the style from afar and until the sheets have loaded. Every passive is drawn as one
// the build hasn't taken: the tree reads no build yet (5c).

import type { DrawnTree, PassiveKind } from '#lib/core.ts';
import type { PassiveSheetName, Rectangle } from '#lib/game-data/format.ts';
import type { TreeOfTheGame } from '#lib/game-data/game-data.ts';
import { type CanvasPlace, type CanvasSize, placeOnCanvas, type TreeView } from './tree-view.ts';

/** The shapes the style draws a passive as, from afar (`--tree-shape-…` of the tokens). */
export const PASSIVE_SHAPES = ['circle', 'diamond'] as const;

/** A shape the style draws a passive as. */
export type PassiveShape = (typeof PASSIVE_SHAPES)[number];

/** The shapes of the style, by what its tokens tell apart. */
export interface PassiveShapes {
	small: PassiveShape;
	notable: PassiveShape;
	keystone: PassiveShape;
	jewelSocket: PassiveShape;
}

/** What the style draws the tree with, read from its tokens (tree-ink.ts). */
export interface TreeInk {
	/** The colour of a link between passives that aren't taken. */
	link: string;
	/** The colours of the shape of a passive that isn't taken: inside, and its line. */
	passiveFill: string;
	passiveLine: string;
	shapes: PassiveShapes;
}

/**
 * The images of the sheets the tree draws from, loaded: the greyed icons and the frames, the
 * icons in colour waiting for the passives a build takes (5c).
 */
export type SheetImages = Readonly<
	Record<Extract<PassiveSheetName, 'greyedIcons' | 'frames'>, CanvasImageSource>
>;

/** What a drawing of the tree reads. */
export interface TreeScene {
	tree: Pick<TreeOfTheGame, 'drawn' | 'sheets'>;
	/** None until the sheets have loaded: the passives are the shapes of the style. */
	art: SheetImages | undefined;
	ink: TreeInk;
}

/** The frame of a small passive that isn't taken, which the art is measured by. */
const SMALL_FRAME = 'PSSkillFrame';

/**
 * The frame of a passive that isn't taken, by its kind, under the name the tree export gives it
 * (`frames` of `PassiveSheets`); none for the start of a class, which keeps the shape of the
 * style at every zoom.
 */
const FRAME_OF_KIND: Readonly<Record<PassiveKind, string | undefined>> = {
	small: SMALL_FRAME,
	attribute: SMALL_FRAME,
	notable: 'NotableFrameUnallocated',
	keystone: 'KeystoneFrameUnallocated',
	jewelSocket: 'JewelFrameUnallocated',
	classStart: undefined,
	ascendancyStart: 'AscendancyStartNode'
};

/**
 * The art replaces the shapes once the frame of a small passive is this many pixels wide
 * (`specs.md`, Passive tree; 2i, the owner, 2026-11-19).
 */
const ART_FROM_FRAME_PIXELS = 2;

/** The radius of the shape of each kind of passive, in units of the tree (js/tree.js). */
const SHAPE_RADIUS: Readonly<Record<PassiveKind, number>> = {
	small: 26,
	attribute: 26,
	notable: 40,
	keystone: 58,
	jewelSocket: 38,
	classStart: 52,
	ascendancyStart: 52
};

/** The smallest radius of a shape, in pixels, so that a passive stays a dot from afar. */
const SMALLEST_SHAPE_RADIUS_PIXELS = 1.5;

/** How far a diamond reaches past the radius of its passive, to weigh as much as a circle. */
const DIAMOND_REACH = 1.25;

/**
 * How far outside the canvas a passive is still drawn, in pixels: half the widest frame of the
 * sheets at their own size (a keystone, 111 pixels), so that none is cut at an edge.
 */
const DRAWN_PAST_THE_EDGE_PIXELS = 60;

/** The shape of the style for a kind of passive: a start is drawn as a notable. */
function shapeOf(kind: PassiveKind, shapes: PassiveShapes): PassiveShape {
	switch (kind) {
		case 'small':
		case 'attribute':
			return shapes.small;
		case 'notable':
		case 'classStart':
		case 'ascendancyStart':
			return shapes.notable;
		case 'keystone':
			return shapes.keystone;
		case 'jewelSocket':
			return shapes.jewelSocket;
		default:
			// A kind added to `PassiveKind` and given no shape here stops the type check.
			kind satisfies never;
			return shapes.small;
	}
}

/** Adds the shape of a passive to the path under way. */
function addShape(
	context: CanvasRenderingContext2D,
	shape: PassiveShape,
	centre: CanvasPlace,
	radiusPixels: number
): void {
	const { xPixels: x, yPixels: y } = centre;
	switch (shape) {
		case 'circle':
			context.moveTo(x + radiusPixels, y);
			context.arc(x, y, radiusPixels, 0, Math.PI * 2);
			return;
		case 'diamond': {
			const reach = radiusPixels * DIAMOND_REACH;
			context.moveTo(x + reach, y);
			context.lineTo(x, y + reach);
			context.lineTo(x - reach, y);
			context.lineTo(x, y - reach);
			context.closePath();
			return;
		}
		default:
			shape satisfies never;
	}
}

/** What places the tree on the canvas: its view and the size of the canvas. */
interface ViewOnCanvas {
	view: TreeView;
	size: CanvasSize;
}

/**
 * Draws the links in one colour, each from its first passive: straight, or along the arc the
 * core gives.
 */
function drawLinks(
	context: CanvasRenderingContext2D,
	{ passives, links }: DrawnTree,
	{ view, size }: ViewOnCanvas,
	colour: string
): void {
	context.beginPath();
	for (const { from, to, arc } of links) {
		const start = placeOnCanvas(view, size, passives[from]);
		context.moveTo(start.xPixels, start.yPixels);
		if (arc === undefined) {
			const end = placeOnCanvas(view, size, passives[to]);
			context.lineTo(end.xPixels, end.yPixels);
		} else {
			const centre = placeOnCanvas(view, size, { x: arc.centreX, y: arc.centreY });
			context.arc(
				centre.xPixels,
				centre.yPixels,
				arc.radius * view.pixelsPerUnit,
				arc.startAngle,
				arc.endAngle,
				arc.turnsAnticlockwise
			);
		}
	}
	context.strokeStyle = colour;
	context.lineWidth = 1;
	context.stroke();
}

/** A piece of a sheet drawn around a place of the canvas, its middle there. */
function drawFromSheet(
	context: CanvasRenderingContext2D,
	sheet: CanvasImageSource,
	{ x, y, width, height }: Rectangle,
	{ centre, pixelsPerSheetPixel }: { centre: CanvasPlace; pixelsPerSheetPixel: number }
): void {
	const [drawnWidth, drawnHeight] = [width * pixelsPerSheetPixel, height * pixelsPerSheetPixel];
	context.drawImage(
		sheet,
		x,
		y,
		width,
		height,
		centre.xPixels - drawnWidth / 2,
		centre.yPixels - drawnHeight / 2,
		drawnWidth,
		drawnHeight
	);
}

/**
 * Draws the passives inside the canvas or just past its edges: its greyed icon under its frame
 * for each one the art is drawn for, and one path of the shapes of the others, filled then lined.
 */
function drawPassives(
	context: CanvasRenderingContext2D,
	{ tree, art, ink }: TreeScene,
	{ view, size }: ViewOnCanvas
): void {
	const { sheets } = tree;
	const pixelsPerSheetPixel = view.pixelsPerUnit / sheets.scale;
	const smallFrame: Rectangle | undefined = sheets.frames[SMALL_FRAME];
	const drawnArt =
		smallFrame !== undefined && smallFrame.width * pixelsPerSheetPixel >= ART_FROM_FRAME_PIXELS
			? art
			: undefined;

	context.imageSmoothingQuality = 'high';
	context.beginPath();
	for (const passive of tree.drawn.passives) {
		const centre = placeOnCanvas(view, size, passive);
		if (
			centre.xPixels < -DRAWN_PAST_THE_EDGE_PIXELS ||
			centre.yPixels < -DRAWN_PAST_THE_EDGE_PIXELS ||
			centre.xPixels > size.widthPixels + DRAWN_PAST_THE_EDGE_PIXELS ||
			centre.yPixels > size.heightPixels + DRAWN_PAST_THE_EDGE_PIXELS
		) {
			continue;
		}
		const frameName = FRAME_OF_KIND[passive.kind];
		const frame: Rectangle | undefined =
			frameName === undefined ? undefined : sheets.frames[frameName];
		if (drawnArt === undefined || frame === undefined) {
			const radiusPixels = Math.max(
				SMALLEST_SHAPE_RADIUS_PIXELS,
				SHAPE_RADIUS[passive.kind] * view.pixelsPerUnit
			);
			addShape(context, shapeOf(passive.kind, ink.shapes), centre, radiusPixels);
			continue;
		}
		const icon: Rectangle | undefined =
			passive.iconIndex === undefined ? undefined : sheets.icons[passive.iconIndex];
		if (icon !== undefined) {
			drawFromSheet(context, drawnArt.greyedIcons, icon, { centre, pixelsPerSheetPixel });
		}
		drawFromSheet(context, drawnArt.frames, frame, { centre, pixelsPerSheetPixel });
	}
	context.fillStyle = ink.passiveFill;
	context.fill();
	context.strokeStyle = ink.passiveLine;
	context.lineWidth = 1;
	context.stroke();
}

/**
 * Draws the tree in a canvas, in place of what it held: the links, then the passives over them.
 * The context counts in the pixels of the page: its canvas scales it to those of the screen.
 */
export function drawTree(
	context: CanvasRenderingContext2D,
	scene: TreeScene,
	view: TreeView,
	size: CanvasSize
): void {
	context.clearRect(0, 0, size.widthPixels, size.heightPixels);
	drawLinks(context, scene.tree.drawn, { view, size }, scene.ink.link);
	drawPassives(context, scene, { view, size });
}
