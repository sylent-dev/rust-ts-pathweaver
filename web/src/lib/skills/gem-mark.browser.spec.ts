// The mark of a gem in a real browser: its icon of the game, its square or its disc, its size; for a
// gem without one, its shape, its colours from the tokens of the style, its halves, its size; and the
// sticky note of a gem the game data don't know.

import { flushSync } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import type { GemAttributes, GemKind } from '#lib/game-data/format.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import '#lib/style/tokens.css';
import { tokenColour } from '#lib/style/token-colour.test-helper.ts';
import GemMark from './GemMark.svelte';

afterEach(() => {
	unmountEveryComponent();
	document.body.replaceChildren();
});

/**
 * The mark of a gem of this kind and these attributes, or of one unknown or not looked up, with the
 * address of its icon or none.
 */
function markOf(
	gem: { kind: GemKind; attributes: GemAttributes } | 'unknown' | 'not-looked-up',
	icon?: string
): HTMLElement {
	const target = document.createElement('div');
	document.body.append(target);
	mountForTest(GemMark, { target, props: { gem, icon } });
	flushSync();
	return target;
}

/** The colour of each shape drawn, the light facet last for a hexagon. */
function fills(mark: HTMLElement): string[] {
	return [...mark.querySelectorAll('polygon')].map((polygon) => getComputedStyle(polygon).fill);
}

describe('the mark of a gem', () => {
	it('is the icon of the game for a gem that has one, a square for a skill, 16 pixels wide', () => {
		const mark = markOf({ kind: 'skill', attributes: ['intelligence'] }, '/skill-icon.webp');

		const icon = mark.querySelector('img');
		expect(mark.querySelector('svg')).toBeNull();
		expect(icon?.getAttribute('src')).toBe('/skill-icon.webp');
		expect([
			icon?.getBoundingClientRect().width,
			getComputedStyle(icon ?? mark).borderRadius
		]).toEqual([16, '3px']);
	});

	it('is the disc of the icon for a support, the square of the image of its item for a lineage support', () => {
		const radii = (['support', 'lineage'] as const).map((kind) => {
			const icon = markOf({ kind, attributes: ['strength'] }, '/support-icon.webp').querySelector(
				'img'
			);
			return getComputedStyle(icon ?? document.body).borderRadius;
		});

		expect(radii).toEqual(['50%', '3px']);
	});

	it('is a hexagon in the colour of its attribute without an icon, under its lighter facet, 10 pixels wide', () => {
		const mark = markOf({ kind: 'skill', attributes: ['strength'] });

		const svg = mark.querySelector('svg');
		expect(svg?.dataset.shape).toBe('hexagon');
		expect(fills(mark)).toEqual([tokenColour('--gem-str'), 'rgb(255, 255, 255)']);
		expect(svg?.getBoundingClientRect().width).toBe(10);
	});

	it('is a square on its tip for a support, without a facet', () => {
		const mark = markOf({ kind: 'lineage', attributes: ['dexterity'] });

		expect(mark.querySelector('svg')?.dataset.shape).toBe('square-on-its-tip');
		expect(fills(mark)).toEqual([tokenColour('--gem-lineage')]);
	});

	it('is cut down the middle for a gem shared between two attributes, the facet over both', () => {
		const mark = markOf({ kind: 'skill', attributes: ['dexterity', 'intelligence'] });

		expect(fills(mark)).toEqual([
			tokenColour('--gem-dex'),
			tokenColour('--gem-int'),
			'rgb(255, 255, 255)'
		]);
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
