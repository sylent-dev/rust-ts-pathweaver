// The brand in a real browser, as each of its parents draws it (specs.md, The brand): the side of
// its mark, the size of its name, the gap between them and where the name sits against the middle
// of the mark.

import { createRawSnippet, flushSync, type Component } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import '#lib/style/tokens.css';
import '#lib/style/base.css';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import FirstVisit from '#lib/home/FirstVisit.svelte';
import SiteBand from '#lib/bands/SiteBand.svelte';
import PhonePage from '#lib/phone/PhonePage.svelte';

afterEach(async () => {
	unmountEveryComponent();
	await resetPageState();
});

/** How the brand is drawn, measured on the page. */
interface BrandLooks {
	markWidthAndHeightPixels: [number, number];
	nameSize: string;
	gapPixels: number;
	/**
	 * How far the middle of the name is below the middle of the mark, to the tenth of a pixel: the
	 * layout places them a hundredth apart.
	 */
	nameBelowMiddlePixels: number;
}

/** Mounts a parent of the brand, with these props, and measures the brand it draws. */
function brandDrawnBy<Props extends Record<string, unknown>>(
	parent: Component<Props>,
	props: Props
): BrandLooks {
	mountForTest(parent, { target: document.body, props });
	flushSync();
	const name = [...document.querySelectorAll('span')].find(
		(span) => span.textContent === 'Pathweaver'
	);
	const mark = name?.parentElement?.querySelector('svg');
	if (name === undefined || mark === null || mark === undefined) {
		throw new Error('no brand drawn');
	}
	const nameBox = name.getBoundingClientRect();
	const markBox = mark.getBoundingClientRect();
	const middle = (box: DOMRect): number => (box.top + box.bottom) / 2;
	return {
		markWidthAndHeightPixels: [markBox.width, markBox.height],
		nameSize: getComputedStyle(name).fontSize,
		gapPixels: nameBox.left - markBox.right,
		// + 0 turns the -0 of a name a hundredth above the middle into 0.
		nameBelowMiddlePixels: Math.round((middle(nameBox) - middle(markBox)) * 10) / 10 + 0
	};
}

describe('the brand', () => {
	it('is drawn in the band of the site, its name 1 pixel below the middle of its mark', () => {
		expect(brandDrawnBy(SiteBand, {})).toEqual({
			markWidthAndHeightPixels: [24, 24],
			nameSize: '16px',
			gapPixels: 8,
			nameBelowMiddlePixels: 1
		});
	});

	it('is drawn at the top of the phone page smaller, its name on the middle of its mark', () => {
		expect(brandDrawnBy(PhonePage, {})).toEqual({
			markWidthAndHeightPixels: [22, 22],
			nameSize: '16px',
			gapPixels: 8,
			nameBelowMiddlePixels: 0
		});
	});

	it('is drawn larger over the first visit, its name further from its mark, its mark large behind', () => {
		const zone = createRawSnippet(() => ({ render: () => '<div></div>' }));
		const brand = brandDrawnBy(FirstVisit, { zone });
		const watermark = document.querySelector('.watermark svg')?.getBoundingClientRect();

		expect([brand, watermark && [watermark.width, watermark.height]]).toEqual([
			{
				markWidthAndHeightPixels: [26, 26],
				nameSize: '22px',
				gapPixels: 10,
				nameBelowMiddlePixels: 0
			},
			[620, 620]
		]);
	});
});
