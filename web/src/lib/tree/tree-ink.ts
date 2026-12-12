// What the style draws the passive tree with (tree-drawing.ts), read from its tokens where the
// canvas is: the canvas reads the same tokens as the style sheets (specs.md, The style).

import { tokenAt } from '#lib/style/tokens.ts';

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

/** How the passives a search finds stand out (`specs.md`, Passive tree: the search). */
export interface FoundInk {
	/** The colour of the veil over the rest of the tree: its shade. */
	veil: string;
	/** The opacity of the veil, from 0 to 1. */
	veilStrength: number;
	/** The colour of the ring around a passive found that the build takes, now or later. */
	ring: string;
	/** The width of that ring, in pixels. */
	ringWidthPixels: number;
	/** How far its glow reaches, in pixels: the blur of its shadow. */
	ringGlowPixels: number;
}

/** What the style draws the tree with, read from its tokens (tree-ink.ts). */
export interface TreeInk {
	links: LinkInk;
	passives: PassiveInk;
	/** The colour of the ring around a passive taken at the level, new there. */
	newRing: string;
	found: FoundInk;
	shapes: PassiveShapes;
}

/** Whether a value of a token names a shape the tree draws. */
function isPassiveShape(value: string): value is PassiveShape {
	const shapeNames: readonly string[] = PASSIVE_SHAPES;
	return shapeNames.includes(value);
}

/**
 * The shape a token of the style names; a circle for a token that names none the tree draws, so
 * that the tree still shows (the shapes of the tokens are pinned by tree-ink.browser.spec.ts).
 */
function shapeAt(element: Element, token: string): PassiveShape {
	const value = tokenAt(element, token);
	return isPassiveShape(value) ? value : 'circle';
}

/**
 * A number of the ink for a token that holds none, so that the tree still shows: a link taken a
 * pixel wide as the others, a link taken later opaque, the passives found over a veil that hides
 * the others, ringed a pixel wide with a glow of a pixel. The numbers of the style are its tokens
 * alone (`tokens.css`).
 */
const NEUTRAL_NUMBER = 1;

/** The number a token of the style holds; the neutral number for one that holds none. */
function numberAt(element: Element, token: string): number {
	const value = Number.parseFloat(tokenAt(element, token));
	return Number.isFinite(value) ? value : NEUTRAL_NUMBER;
}

/** What the style draws the tree with, where its canvas is. */
export function treeInkAt(canvas: Element): TreeInk {
	return {
		links: {
			dimmed: tokenAt(canvas, '--tree-edge'),
			faded: tokenAt(canvas, '--tree-later'),
			lit: tokenAt(canvas, '--tree-edge-taken'),
			litWidthPixels: numberAt(canvas, '--tree-edge-width'),
			firstSet: tokenAt(canvas, '--tree-set-1'),
			secondSet: tokenAt(canvas, '--tree-set-2'),
			fadedSetStrength: numberAt(canvas, '--tree-later-set-strength')
		},
		passives: {
			fill: tokenAt(canvas, '--tree-node'),
			line: tokenAt(canvas, '--tree-node-line'),
			fadedLine: tokenAt(canvas, '--tree-later'),
			lit: tokenAt(canvas, '--tree-taken')
		},
		newRing: tokenAt(canvas, '--accent'),
		found: {
			veil: tokenAt(canvas, '--tree-surface'),
			veilStrength: numberAt(canvas, '--tree-found-veil-strength'),
			ring: tokenAt(canvas, '--tree-found-ring'),
			ringWidthPixels: numberAt(canvas, '--tree-found-ring-width'),
			ringGlowPixels: numberAt(canvas, '--tree-found-ring-glow')
		},
		shapes: {
			small: shapeAt(canvas, '--tree-shape-small'),
			notable: shapeAt(canvas, '--tree-shape-notable'),
			keystone: shapeAt(canvas, '--tree-shape-keystone'),
			jewelSocket: shapeAt(canvas, '--tree-shape-jewel')
		}
	};
}
