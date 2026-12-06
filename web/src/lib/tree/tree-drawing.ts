// The drawing of the passive tree of a build in a canvas (specs.md, Passive tree), from
// js/tree-game.js of the mock-up: the links as the core gives them, straight or along their arc,
// then the passives, with the icons and the frames of the game once a frame is wide enough to be
// seen, as the shapes of the style from afar and until the sheets have loaded. At the level, the
// passives the build has taken are lit, in colour, those it takes later faded and the others
// dimmed, those it takes at this very level ringed; a link is drawn as the weaker of its two
// passives, in the colour of its weapon set, a link taken of one set alone at the strength of its
// set (tree-set-switch.ts). Under it all, the portrait of the ascendancy of the
// build at the centre, around its passives.

import type {
	DrawnPassive,
	DrawnTree,
	PassiveAtLevel,
	PassiveKind,
	TakenIn,
	TreeAtLevel
} from '#lib/core.ts';
import type { PassiveSheetName, PassiveSheets, Rectangle } from '#lib/game-data/format.ts';
import { frameNameOf, SMALL_FRAME } from './tree-art.ts';
import type { SetStrengths } from './tree-set-switch.ts';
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

/** The colours of the links, and how they are drawn. */
export interface LinkInk {
	/** Between passives the build doesn't take. */
	dimmed: string;
	/** Taken later, in both weapon sets or in none. */
	faded: string;
	/** Taken, in both weapon sets or in none. */
	lit: string;
	/** The width of a link taken, in pixels; the others are a pixel wide. */
	litWidthPixels: number;
	/** Of the passives of one weapon set alone, taken or taken later. */
	firstSet: string;
	secondSet: string;
	/** The opacity of a link taken later of one weapon set alone, from 0 to 1. */
	fadedSetStrength: number;
}

/** The colours of the shapes of the passives, from afar and until the sheets have loaded. */
export interface PassiveInk {
	/** Inside a passive the build hasn't taken, taken later or not. */
	fill: string;
	/** The line of a passive the build doesn't take. */
	line: string;
	/** The line of a passive taken later. */
	fadedLine: string;
	/** Inside a passive taken, and its line. */
	lit: string;
}

/** What the style draws the tree with, read from its tokens (tree-ink.ts). */
export interface TreeInk {
	links: LinkInk;
	passives: PassiveInk;
	/** The colour of the ring around a passive taken at the level, new there. */
	newRing: string;
	shapes: PassiveShapes;
}

/** The images of the sheets the tree draws from, loaded: the icons in colour and greyed, the frames. */
export type SheetImages = Readonly<Record<PassiveSheetName, CanvasImageSource>>;

/**
 * How the build takes each passive drawn at the level, by its place among them: none for one it
 * doesn't take, before nor after.
 */
export type TakenAtLevel = readonly (PassiveAtLevel | undefined)[];

/** What a drawing of the tree reads. */
export interface TreeScene {
	/** What the tree draws for the build. */
	drawn: DrawnTree;
	takenAtLevel: TakenAtLevel;
	sheets: PassiveSheets;
	/** None until the sheets have loaded: the passives are the shapes of the style. */
	art: SheetImages | undefined;
	/** The portrait of the ascendancy of the build; none until it has loaded, or without one. */
	portrait: CanvasImageSource | undefined;
	ink: TreeInk;
	/** The opacity of the links taken of each weapon set alone, after the set shown. */
	setStrengths: SetStrengths;
}

/** How a passive or a link shows at the level, from the weakest to the strongest. */
const LOOKS = ['dimmed', 'faded', 'lit'] as const;

/** Not taken (dimmed), taken later (faded) or taken (lit). */
type Look = (typeof LOOKS)[number];

/** The weapon sets a link is drawn in the colour of. */
type LinkSet = 'shared' | 'firstSet' | 'secondSet';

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

/**
 * The radius of the portrait of the ascendancy around the centre of the tree, in units of the
 * tree: inside the frames of the starts of the classes, 1,443 units from the centre (js/tree.js
 * of the mock-up), around the passives of the ascendancy, 1,267 units at most at 0.5.5.
 */
const PORTRAIT_RADIUS = 1380;

/** The opacity of the portrait (specs.md, Passive tree; 2i2, the owner, 2026-11-20). */
const PORTRAIT_OPACITY = 0.4;

/** The width of the ring around a passive new at the level, in pixels (js/tree.js). */
const NEW_RING_WIDTH_PIXELS = 2;

/** How far the ring of a passive new at the level is from its edge, in pixels (js/tree.js). */
const NEW_RING_GAP_PIXELS = 5;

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

/** Adds the shape of a passive to a path. */
function addShape(
	path: Path2D,
	shape: PassiveShape,
	centre: CanvasPlace,
	radiusPixels: number
): void {
	const { xPixels: x, yPixels: y } = centre;
	switch (shape) {
		case 'circle':
			path.moveTo(x + radiusPixels, y);
			path.arc(x, y, radiusPixels, 0, Math.PI * 2);
			return;
		case 'diamond': {
			const reach = radiusPixels * DIAMOND_REACH;
			path.moveTo(x + reach, y);
			path.lineTo(x, y + reach);
			path.lineTo(x - reach, y);
			path.lineTo(x, y - reach);
			path.closePath();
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

/** How the build takes each passive drawn at the level, by its place among them. */
export function takenAtLevelOf(drawn: DrawnTree, atLevel: TreeAtLevel): TakenAtLevel {
	const takenAtLevel: (PassiveAtLevel | undefined)[] = drawn.passives.map(() => undefined);
	for (const passive of atLevel.passives) {
		takenAtLevel[passive.drawnPlace] = passive;
	}
	return takenAtLevel;
}

/** How a passive shows at the level, after the way the build takes it. */
function lookOf(taken: PassiveAtLevel | undefined): Look {
	const state = taken?.state;
	switch (state) {
		case undefined:
			return 'dimmed';
		case 'takenLater':
			return 'faded';
		case 'taken':
		case 'newlyTaken':
			return 'lit';
		default:
			state satisfies never;
			return 'dimmed';
	}
}

/** The weaker of two looks, which a link between two passives shows. */
function weakerLook(first: Look, second: Look): Look {
	return LOOKS.indexOf(first) < LOOKS.indexOf(second) ? first : second;
}

/** The weapon sets a passive is taken in, as the bits of set I and of set II. */
const SET_BITS: Readonly<Record<TakenIn, number>> = {
	bothSets: 0b11,
	firstSetAlone: 0b01,
	secondSetAlone: 0b10
};

/**
 * The weapon set of a link between two passives taken, now or later: the one both are taken in,
 * the link shared when they share both or none (a passive of set I beside one of set II).
 */
function setOfLink(first: TakenIn, second: TakenIn): LinkSet {
	switch (SET_BITS[first] & SET_BITS[second]) {
		case SET_BITS.firstSetAlone:
			return 'firstSet';
		case SET_BITS.secondSetAlone:
			return 'secondSet';
		default:
			return 'shared';
	}
}

/** The stroke of a group of links: its colour, its width in pixels and its opacity. */
interface LinkStroke {
	colour: string;
	widthPixels: number;
	strength: number;
}

/** The groups of links in the order they are drawn, each one path: the strongest over the others. */
const LINK_GROUPS = [
	'dimmed',
	'faded shared',
	'faded firstSet',
	'faded secondSet',
	'lit shared',
	'lit firstSet',
	'lit secondSet'
] as const;

/** A group of links that share a stroke. */
type LinkGroup = (typeof LINK_GROUPS)[number];

/** The stroke of each group of links. */
function linkStrokes(ink: LinkInk, setStrengths: SetStrengths): Record<LinkGroup, LinkStroke> {
	const thin = (colour: string, strength = 1): LinkStroke => ({ colour, widthPixels: 1, strength });
	const thick = (colour: string, strength = 1): LinkStroke => ({
		colour,
		widthPixels: ink.litWidthPixels,
		strength
	});
	return {
		dimmed: thin(ink.dimmed),
		'faded shared': thin(ink.faded),
		'faded firstSet': thin(ink.firstSet, ink.fadedSetStrength),
		'faded secondSet': thin(ink.secondSet, ink.fadedSetStrength),
		'lit shared': thick(ink.lit),
		'lit firstSet': thick(ink.firstSet, setStrengths.firstSet),
		'lit secondSet': thick(ink.secondSet, setStrengths.secondSet)
	};
}

/** The group a link is drawn in, after how the build takes its two passives. */
function groupOfLink(
	first: PassiveAtLevel | undefined,
	second: PassiveAtLevel | undefined
): LinkGroup {
	if (first === undefined || second === undefined) {
		return 'dimmed';
	}
	const look = weakerLook(lookOf(first), lookOf(second));
	return look === 'dimmed' ? 'dimmed' : `${look} ${setOfLink(first.weaponSets, second.weaponSets)}`;
}

/**
 * Draws the links, each from its first passive, straight or along the arc the core gives, one
 * path for each group of links.
 */
function drawLinks(
	context: CanvasRenderingContext2D,
	{ drawn: { passives, links }, takenAtLevel, ink, setStrengths }: TreeScene,
	{ view, size }: ViewOnCanvas
): void {
	const paths: Record<LinkGroup, Path2D> = {
		dimmed: new Path2D(),
		'faded shared': new Path2D(),
		'faded firstSet': new Path2D(),
		'faded secondSet': new Path2D(),
		'lit shared': new Path2D(),
		'lit firstSet': new Path2D(),
		'lit secondSet': new Path2D()
	};
	for (const { from, to, arc } of links) {
		const path = paths[groupOfLink(takenAtLevel[from], takenAtLevel[to])];
		const start = placeOnCanvas(view, size, passives[from]);
		path.moveTo(start.xPixels, start.yPixels);
		if (arc === undefined) {
			const end = placeOnCanvas(view, size, passives[to]);
			path.lineTo(end.xPixels, end.yPixels);
		} else {
			const centre = placeOnCanvas(view, size, { x: arc.centreX, y: arc.centreY });
			path.arc(
				centre.xPixels,
				centre.yPixels,
				arc.radius * view.pixelsPerUnit,
				arc.startAngle,
				arc.endAngle,
				arc.turnsAnticlockwise
			);
		}
	}
	const strokes = linkStrokes(ink.links, setStrengths);
	for (const group of LINK_GROUPS) {
		const { colour, widthPixels, strength } = strokes[group];
		context.strokeStyle = colour;
		context.lineWidth = widthPixels;
		context.globalAlpha = strength;
		context.stroke(paths[group]);
	}
	context.globalAlpha = 1;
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

/** Whether a place of the canvas is past its edges by more than a passive is still drawn at. */
function isFarPastTheEdges({ xPixels, yPixels }: CanvasPlace, size: CanvasSize): boolean {
	return (
		xPixels < -DRAWN_PAST_THE_EDGE_PIXELS ||
		yPixels < -DRAWN_PAST_THE_EDGE_PIXELS ||
		xPixels > size.widthPixels + DRAWN_PAST_THE_EDGE_PIXELS ||
		yPixels > size.heightPixels + DRAWN_PAST_THE_EDGE_PIXELS
	);
}

/** The radius of the shape of a passive of this kind, in pixels, never smaller than a dot. */
function shapeRadiusPixels(kind: PassiveKind, view: TreeView): number {
	return Math.max(SMALLEST_SHAPE_RADIUS_PIXELS, SHAPE_RADIUS[kind] * view.pixelsPerUnit);
}

/** The fill and the line of the shapes of the passives of each look. */
function shapeColours(ink: PassiveInk): Record<Look, { fill: string; line: string }> {
	return {
		dimmed: { fill: ink.fill, line: ink.line },
		faded: { fill: ink.fill, line: ink.fadedLine },
		lit: { fill: ink.lit, line: ink.lit }
	};
}

/** How the art of the passives is drawn at a view. */
export interface ArtAtView {
	sheets: PassiveSheets;
	/** Whether the art is drawn: the sheets have loaded, and the view is close enough. */
	isDrawn: boolean;
	/** How many pixels of the canvas a pixel of the sheets takes. */
	pixelsPerSheetPixel: number;
}

/**
 * How the art is drawn at a view, its sheets loaded or not (`isLoaded`): from the view where the
 * frame of a small passive is 2 pixels wide.
 */
export function artAtView(sheets: PassiveSheets, isLoaded: boolean, view: TreeView): ArtAtView {
	const pixelsPerSheetPixel = view.pixelsPerUnit / sheets.scale;
	const smallFrame: Rectangle | undefined = sheets.frames[SMALL_FRAME];
	const isCloseEnough =
		smallFrame !== undefined && smallFrame.width * pixelsPerSheetPixel >= ART_FROM_FRAME_PIXELS;
	return { sheets, isDrawn: isLoaded && isCloseEnough, pixelsPerSheetPixel };
}

/** The frame of the art a passive is drawn in, none while it is drawn as its shape. */
function drawnFrame(
	passive: DrawnPassive,
	taken: PassiveAtLevel | undefined,
	art: ArtAtView
): Rectangle | undefined {
	if (!art.isDrawn) {
		return undefined;
	}
	const frameName = frameNameOf(passive, lookOf(taken) === 'lit' ? 'taken' : 'notTaken');
	return frameName === undefined ? undefined : art.sheets.frames[frameName];
}

/**
 * The radius a passive is drawn at, in pixels: half the width of its frame once the art is
 * drawn, about twice its shape; else its shape. What the pointer reaches it within, and what its
 * card lies beside.
 */
export function drawnRadiusPixels(
	passive: DrawnPassive,
	taken: PassiveAtLevel | undefined,
	art: ArtAtView,
	view: TreeView
): number {
	return radiusInFrame(drawnFrame(passive, taken, art), passive.kind, { art, view });
}

/** The radius of a passive drawn in this frame of the art, or as its shape without one. */
function radiusInFrame(
	frame: Rectangle | undefined,
	kind: PassiveKind,
	{ art, view }: { art: ArtAtView; view: TreeView }
): number {
	return frame === undefined
		? shapeRadiusPixels(kind, view)
		: (frame.width * art.pixelsPerSheetPixel) / 2;
}

/**
 * Draws the passives inside the canvas or just past its edges: its icon under its frame for each
 * one the art is drawn for, in colour when taken, greyed otherwise; one path of the shapes of the
 * others for each look, filled then lined; and the rings of those new at the level.
 */
function drawPassives(
	context: CanvasRenderingContext2D,
	{ drawn, takenAtLevel, sheets, art, ink }: TreeScene,
	{ view, size }: ViewOnCanvas
): void {
	const artAt = artAtView(sheets, art !== undefined, view);
	const { pixelsPerSheetPixel } = artAt;
	const drawnArt = artAt.isDrawn ? art : undefined;
	const shapes: Record<Look, Path2D> = {
		dimmed: new Path2D(),
		faded: new Path2D(),
		lit: new Path2D()
	};
	const newRings = new Path2D();

	context.imageSmoothingQuality = 'high';
	for (const [place, passive] of drawn.passives.entries()) {
		const centre = placeOnCanvas(view, size, passive);
		if (isFarPastTheEdges(centre, size)) {
			continue;
		}
		const look = lookOf(takenAtLevel[place]);
		const isLit = look === 'lit';
		const frame = drawnFrame(passive, takenAtLevel[place], artAt);
		const radiusPixels = radiusInFrame(frame, passive.kind, { art: artAt, view });
		if (takenAtLevel[place]?.state === 'newlyTaken') {
			addShape(newRings, 'circle', centre, radiusPixels + NEW_RING_GAP_PIXELS);
		}
		if (drawnArt === undefined || frame === undefined) {
			addShape(shapes[look], shapeOf(passive.kind, ink.shapes), centre, radiusPixels);
			continue;
		}
		const icon: Rectangle | undefined =
			passive.iconIndex === undefined ? undefined : sheets.icons[passive.iconIndex];
		if (icon !== undefined) {
			const iconSheet = isLit ? drawnArt.icons : drawnArt.greyedIcons;
			drawFromSheet(context, iconSheet, icon, { centre, pixelsPerSheetPixel });
		}
		drawFromSheet(context, drawnArt.frames, frame, { centre, pixelsPerSheetPixel });
	}
	const colours = shapeColours(ink.passives);
	for (const look of LOOKS) {
		context.fillStyle = colours[look].fill;
		context.fill(shapes[look]);
		context.strokeStyle = colours[look].line;
		context.lineWidth = 1;
		context.stroke(shapes[look]);
	}
	// How many are new, the box « New at N » says (specs.md, Passive tree).
	context.strokeStyle = ink.newRing;
	context.lineWidth = NEW_RING_WIDTH_PIXELS;
	context.stroke(newRings);
}

/** Draws the portrait of the ascendancy at the centre of the tree, in a disc, see-through. */
function drawPortrait(
	context: CanvasRenderingContext2D,
	portrait: CanvasImageSource,
	{ view, size }: ViewOnCanvas
): void {
	const centre = placeOnCanvas(view, size, { x: 0, y: 0 });
	const radiusPixels = PORTRAIT_RADIUS * view.pixelsPerUnit;
	const disc = new Path2D();
	addShape(disc, 'circle', centre, radiusPixels);
	context.save();
	context.clip(disc);
	context.globalAlpha = PORTRAIT_OPACITY;
	context.drawImage(
		portrait,
		centre.xPixels - radiusPixels,
		centre.yPixels - radiusPixels,
		radiusPixels * 2,
		radiusPixels * 2
	);
	context.restore();
}

/**
 * Draws the tree of a build at a level in a canvas, in place of what it held: the portrait of its
 * ascendancy, the links over it, then the passives and their rings. The context counts in the
 * pixels of the page: its canvas scales it to those of the screen.
 */
export function drawTree(
	context: CanvasRenderingContext2D,
	scene: TreeScene,
	view: TreeView,
	size: CanvasSize
): void {
	context.clearRect(0, 0, size.widthPixels, size.heightPixels);
	if (scene.portrait !== undefined) {
		drawPortrait(context, scene.portrait, { view, size });
	}
	drawLinks(context, scene, { view, size });
	drawPassives(context, scene, { view, size });
}
