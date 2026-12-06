// What the style draws the passive tree with (tree-drawing.ts), read from its tokens where the
// canvas is: the canvas reads the same tokens as the style sheets (specs.md, The style).

import { tokenAt } from '#lib/style/tokens.ts';
import { PASSIVE_SHAPES, type PassiveShape, type TreeInk } from './tree-drawing.ts';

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
 * pixel wide as the others, a link taken later opaque. The numbers of the style are its tokens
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
		shapes: {
			small: shapeAt(canvas, '--tree-shape-small'),
			notable: shapeAt(canvas, '--tree-shape-notable'),
			keystone: shapeAt(canvas, '--tree-shape-keystone'),
			jewelSocket: shapeAt(canvas, '--tree-shape-jewel')
		}
	};
}
