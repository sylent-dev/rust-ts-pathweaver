// The drawing of the passive tree of a build in a canvas (specs.md, Passive tree), from
// js/tree-game.js of the mock-up: the links as the core gives them, straight or along their arc,
// then the passives, with the icons and the frames of the game once a frame is wide enough to be
// seen, as the shapes of the style from afar and until the sheets have loaded. At the level, the
// passives the build has taken are lit, in colour, those it takes later faded and the others
// dimmed, those it takes at this very level ringed; a link is drawn as the weaker of its two
// passives, in the colour of its weapon set, a link taken of one set alone at the strength of its
// set (tree-set-switch.ts); each look read from passive-looks.ts. Under it all, the portrait of
// the ascendancy of the build at the centre, around its passives. While the page searches the
// tree, a veil of its shade over the rest, and the passives found drawn over the veil; the rings
// of those the build takes on a canvas of their own (drawFoundRings), which pulses.

import type { DrawnTree, PassiveKind } from '#lib/core.ts';
import type { PassiveSheets, Rectangle } from '#lib/game-data/format.ts';
import {
	artAtView,
	drawnFrame,
	groupOfLink,
	LINK_GROUPS,
	type LinkGroup,
	type Look,
	lookOf,
	LOOKS,
	radiusInFrame
} from './passive-looks.ts';
import { foundInTheBuild } from './passive-search.ts';
import type { TakenAtLevel } from './taken-at-level.ts';
import type { SheetImages } from './tree-images.ts';
import type {
	FoundInk,
	LinkInk,
	PassiveInk,
	PassiveShape,
	PassiveShapes,
	TreeInk
} from './tree-ink.ts';
import type { SetStrengths } from './tree-set-switch.ts';
import { type CanvasPlace, type CanvasSize, placeOnCanvas, type TreeView } from './tree-view.ts';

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
	/**
	 * The places of the passives the search of the page finds among those drawn (passive-search.ts),
	 * none while it searches nothing.
	 */
	found: ReadonlySet<number> | undefined;
}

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

/**
 * How far the ring of a passive found is from its edge, in pixels, inside the ring of what is new
 * (js/tree-search.js of the mock-up, drawFound).
 */
const FOUND_RING_GAP_PIXELS = 1.5;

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

/** The stroke of a group of links: its colour, its width in pixels and its opacity. */
interface LinkStroke {
	colour: string;
	widthPixels: number;
	strength: number;
}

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

/** The fill and the line of the shapes of the passives of each look. */
function shapeColours(ink: PassiveInk): Record<Look, { fill: string; line: string }> {
	return {
		dimmed: { fill: ink.fill, line: ink.line },
		faded: { fill: ink.fill, line: ink.fadedLine },
		lit: { fill: ink.lit, line: ink.lit }
	};
}

/**
 * Draws the passives inside the canvas or just past its edges, those whose place `isDrawn`: its
 * icon under its frame for each one the art is drawn for, in colour when taken, greyed otherwise;
 * one path of the shapes of the others for each look, filled then lined; and the rings of those
 * new at the level.
 */
function drawPassives(
	context: CanvasRenderingContext2D,
	{ drawn, takenAtLevel, sheets, art, ink }: TreeScene,
	{ view, size }: ViewOnCanvas,
	isDrawn: (place: number) => boolean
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
		if (!isDrawn(place)) {
			continue;
		}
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
 * Lays the veil of a search over the whole tree drawn, in its shade, see-through: the links and
 * the passives under it stay faint (`specs.md`, Passive tree: the search).
 */
function drawVeil(
	context: CanvasRenderingContext2D,
	{ veil, veilStrength }: FoundInk,
	size: CanvasSize
): void {
	context.fillStyle = veil;
	context.globalAlpha = veilStrength;
	context.fillRect(0, 0, size.widthPixels, size.heightPixels);
	context.globalAlpha = 1;
}

/**
 * Draws the tree of a build at a level in a canvas, in place of what it held: the portrait of its
 * ascendancy, the links over it, then the passives and their rings; while the page searches the
 * tree, the passives found are drawn over a veil laid on the rest, in their state at the level,
 * without their links. The context counts in the pixels of the page: its canvas scales it
 * to those of the screen.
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
	const { found } = scene;
	if (found === undefined) {
		drawPassives(context, scene, { view, size }, () => true);
		return;
	}
	// Each passive drawn once, those found over the veil alone: drawn under it too, a search of a
	// word as wide as « increased » took nearly half as much time again (tree-drawing-cost.browser.spec.ts).
	drawPassives(context, scene, { view, size }, (place) => !found.has(place));
	drawVeil(context, scene.ink.found, size);
	drawPassives(context, scene, { view, size }, (place) => found.has(place));
}

/**
 * Draws the rings of the passives a search finds that the build takes, now or later, in place of
 * what the canvas held, on a canvas of their own over the tree, whose strength alone pulses: thin,
 * hugging the passive inside the ring of what is new, with a glow (`specs.md`, Passive tree: the
 * search). Nothing while the page searches nothing.
 */
export function drawFoundRings(
	context: CanvasRenderingContext2D,
	{ drawn, takenAtLevel, sheets, art, ink, found }: TreeScene,
	view: TreeView,
	size: CanvasSize
): void {
	context.clearRect(0, 0, size.widthPixels, size.heightPixels);
	if (found === undefined) {
		return;
	}
	const artAt = artAtView(sheets, art !== undefined, view);
	const { ring, ringWidthPixels, ringGlowPixels } = ink.found;
	const rings = new Path2D();
	for (const place of foundInTheBuild(found, takenAtLevel)) {
		const passive = drawn.passives[place];
		if (passive === undefined) {
			continue;
		}
		const centre = placeOnCanvas(view, size, passive);
		if (isFarPastTheEdges(centre, size)) {
			continue;
		}
		const frame = drawnFrame(passive, takenAtLevel[place], artAt);
		const radiusPixels = radiusInFrame(frame, passive.kind, { art: artAt, view });
		addShape(rings, 'circle', centre, radiusPixels + FOUND_RING_GAP_PIXELS + ringWidthPixels);
	}
	context.strokeStyle = ring;
	context.lineWidth = ringWidthPixels;
	context.shadowColor = ring;
	context.shadowBlur = ringGlowPixels;
	context.stroke(rings);
	context.shadowBlur = 0;
}
