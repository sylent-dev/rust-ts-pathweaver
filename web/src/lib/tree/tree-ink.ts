// What the style draws the passive tree with (tree-drawing.ts), read from its tokens where the
// canvas is: the canvas reads the same tokens as the style sheets (specs.md, The style).

import { tokenAt } from '#lib/style/tokens.ts';
import type { PassiveShape, TreeInk } from './tree-drawing.ts';

/** The shapes a token of the style may name. */
const PASSIVE_SHAPES: readonly string[] = ['circle', 'diamond'] satisfies PassiveShape[];

/** Whether a value of a token names a shape the tree draws. */
function isPassiveShape(value: string): value is PassiveShape {
	return PASSIVE_SHAPES.includes(value);
}

/**
 * The shape a token of the style names. One it doesn't know is said in the console and drawn as
 * a circle, so that the tree still shows.
 */
function shapeAt(element: Element, token: string): PassiveShape {
	const value = tokenAt(element, token);
	if (isPassiveShape(value)) {
		return value;
	}
	console.warn(`tree: ${token} names no shape the tree draws, a circle is drawn`, value);
	return 'circle';
}

/** What the style draws the tree with, where its canvas is. */
export function treeInkAt(canvas: Element): TreeInk {
	return {
		link: tokenAt(canvas, '--tree-edge'),
		passiveFill: tokenAt(canvas, '--tree-node'),
		passiveLine: tokenAt(canvas, '--tree-node-line'),
		shapes: {
			small: shapeAt(canvas, '--tree-shape-small'),
			notable: shapeAt(canvas, '--tree-shape-notable'),
			keystone: shapeAt(canvas, '--tree-shape-keystone'),
			jewelSocket: shapeAt(canvas, '--tree-shape-jewel')
		}
	};
}
