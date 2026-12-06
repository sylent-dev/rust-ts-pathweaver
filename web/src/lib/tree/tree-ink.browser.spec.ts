// The ink of the passive tree read from the tokens of the style, in a real browser.

import { afterEach, describe, expect, it, vi } from 'vitest';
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
	it('is that of the tokens of the style: a passive in the colour of the page, its shapes', () => {
		expect(treeInkAt(canvasIn())).toEqual({
			link: '#18223a',
			passiveFill: '#0c111b',
			passiveLine: '#2a3a5c',
			shapes: { small: 'circle', notable: 'circle', keystone: 'diamond', jewelSocket: 'diamond' }
		});
	});

	it('is read where the canvas is, a block setting tokens of its own', () => {
		const block = document.createElement('div');
		block.style.setProperty('--tree-edge', '#123456');
		block.style.setProperty('--tree-shape-jewel', 'circle');

		const ink = treeInkAt(canvasIn(block));

		expect([ink.link, ink.shapes.jewelSocket]).toEqual(['#123456', 'circle']);
	});

	it('draws a circle for a shape the tree does not draw, and says so', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		const block = document.createElement('div');
		block.style.setProperty('--tree-shape-keystone', 'star');

		const ink = treeInkAt(canvasIn(block));

		expect(ink.shapes.keystone).toBe('circle');
		expect(warn.mock.calls).toEqual([
			['tree: --tree-shape-keystone names no shape the tree draws, a circle is drawn', 'star']
		]);
	});
});
