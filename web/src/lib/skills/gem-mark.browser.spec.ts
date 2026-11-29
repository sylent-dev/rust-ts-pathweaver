// The mark of a gem in a real browser: its shape, its colours from the tokens of the style, its
// halves, its size, and the sticky note of a gem the game data don't know.

import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import type { GemAttributes, GemKind } from '#lib/game-data/format.ts';
import '#lib/style/tokens.css';
import GemMark from './GemMark.svelte';

let mountedMark: ReturnType<typeof mount> | undefined;

afterEach(() => {
	if (mountedMark !== undefined) {
		void unmount(mountedMark);
		mountedMark = undefined;
	}
	document.body.replaceChildren();
});

/** The mark of a gem of this kind and these attributes, or of one unknown or not looked up. */
function markOf(
	gem: { kind: GemKind; attributes: GemAttributes } | 'unknown' | 'not-looked-up'
): HTMLElement {
	const target = document.createElement('div');
	document.body.append(target);
	mountedMark = mount(GemMark, { target, props: { gem } });
	flushSync();
	return target;
}

/** The colour of each shape drawn, the light facet last for a hexagon. */
function fills(mark: HTMLElement): string[] {
	return [...mark.querySelectorAll('polygon')].map((polygon) => getComputedStyle(polygon).fill);
}

/** The colour of a token of the style. */
function token(name: string): string {
	const probe = document.createElement('span');
	probe.style.color = `var(${name})`;
	document.body.append(probe);
	const colour = getComputedStyle(probe).color;
	probe.remove();
	return colour;
}

describe('the mark of a gem', () => {
	it('is a hexagon in the colour of its attribute, under its lighter facet, 10 pixels wide', () => {
		const mark = markOf({ kind: 'skill', attributes: ['strength'] });

		const svg = mark.querySelector('svg');
		expect(svg?.dataset.shape).toBe('hexagon');
		expect(fills(mark)).toEqual([token('--gem-str'), 'rgb(255, 255, 255)']);
		expect(svg?.getBoundingClientRect().width).toBe(10);
	});

	it('is a square on its tip for a support, without a facet', () => {
		const mark = markOf({ kind: 'lineage', attributes: ['dexterity'] });

		expect(mark.querySelector('svg')?.dataset.shape).toBe('square-on-its-tip');
		expect(fills(mark)).toEqual([token('--gem-lineage')]);
	});

	it('is cut down the middle for a gem shared between two attributes, the facet over both', () => {
		const mark = markOf({ kind: 'skill', attributes: ['dexterity', 'intelligence'] });

		expect(fills(mark)).toEqual([token('--gem-dex'), token('--gem-int'), 'rgb(255, 255, 255)']);
	});

	it("is the sticky note « ? » for a gem the game data don't know", () => {
		const mark = markOf('unknown');

		expect(mark.querySelector('svg')).toBeNull();
		expect(mark.textContent.trim()).toBe('?');
	});

	it('is an empty place of its size for a gem not looked up yet', () => {
		const mark = markOf('not-looked-up');

		const place = mark.querySelector('.gem-mark');
		expect([place?.textContent, place?.getBoundingClientRect().width]).toEqual(['', 10]);
	});
});
