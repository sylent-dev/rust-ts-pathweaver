// The ink of the passive tree read from the tokens of the style, in a real browser.

import { afterEach, describe, expect, it } from 'vitest';
import '#lib/style/tokens.css';
import { treeInkAt } from './tree-ink.ts';

afterEach(() => {
	document.body.replaceChildren();
});

/** A canvas on the page, in a block that may set tokens of its own. */
function canvasIn(block: HTMLElement = document.createElement('div')): HTMLCanvasElement {
	const canvas = document.createElement('canvas');
	block.append(canvas);
	document.body.append(block);
	return canvas;
}

describe('the ink of the passive tree', () => {
	it('is that of the tokens of the style: the sets red and green, a passive in the colour of the page, the ring of the accent, the veil of a search in the shade of the tree, its shapes', () => {
		expect(treeInkAt(canvasIn())).toEqual({
			links: {
				dimmed: '#18223a',
				faded: '#4b5f86',
				lit: '#e3eaf5',
				litWidthPixels: 1.8,
				firstSet: '#ef4444',
				secondSet: '#22c55e',
				fadedSetStrength: 0.6
			},
			passives: { fill: '#0c111b', line: '#2a3a5c', fadedLine: '#4b5f86', lit: '#e3eaf5' },
			newRing: '#60a5fa',
			found: {
				veil: '#070b12',
				veilStrength: 0.6,
				ring: '#ffffff',
				ringWidthPixels: 1.5,
				ringGlowPixels: 6
			},
			shapes: { small: 'circle', notable: 'circle', keystone: 'diamond', jewelSocket: 'diamond' }
		});
	});

	it('is read where the canvas is, a block setting tokens of its own', () => {
		const block = document.createElement('div');
		block.style.setProperty('--tree-edge', '#123456');
		block.style.setProperty('--tree-shape-jewel', 'circle');

		const ink = treeInkAt(canvasIn(block));

		expect([ink.links.dimmed, ink.shapes.jewelSocket]).toEqual(['#123456', 'circle']);
	});

	it('draws a link taken a pixel wide, and one taken later opaque, for a token that holds no number', () => {
		const block = document.createElement('div');
		block.style.setProperty('--tree-edge-width', 'wide');
		block.style.setProperty('--tree-later-set-strength', 'faint');

		const { links } = treeInkAt(canvasIn(block));

		expect([links.litWidthPixels, links.fadedSetStrength]).toEqual([1, 1]);
	});

	it('draws a circle for a shape the tree does not draw', () => {
		const block = document.createElement('div');
		block.style.setProperty('--tree-shape-keystone', 'star');

		expect(treeInkAt(canvasIn(block)).shapes.keystone).toBe('circle');
	});
});
