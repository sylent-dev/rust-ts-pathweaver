// The foot of the site in a real browser: its links under four headings, each site of its own in a
// new tab; the notice of Grinding Gear Games on one line, and the name of the site over « by
// Sylent », on the line of the notice; the mark in a watermark, laid by its rule (foot-mark.ts).

import { flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import {
	markPlaceOnPaper,
	PAPER_LEFT_PIXELS,
	PAPER_ROW_PIXELS,
	PAPER_TRIANGLE_PIXELS
} from './foot-mark.ts';
import '#lib/style/tokens.css';
import SiteFoot from './SiteFoot.svelte';

beforeEach(async () => {
	// The narrowest window of the page (specs.md, Screens), where the foot holds on its rows.
	await page.viewport(900, 700);
	mountForTest(SiteFoot, { target: document.body });
	flushSync();
});

afterEach(async () => {
	unmountEveryComponent();
	await resetPageState();
});

const foot = page.getByRole('contentinfo');

describe('the foot of the site', () => {
	it('sorts its links under four headings, each site of its own in a new tab', () => {
		const columns = [...foot.element().querySelectorAll('h2')].map((heading) => [
			heading.textContent,
			[...(heading.nextElementSibling?.querySelectorAll('a, button') ?? [])].map((link) =>
				link instanceof HTMLAnchorElement
					? [link.textContent, link.href, link.target, link.getAttribute('aria-label')]
					: [link.textContent, 'a button']
			)
		]);

		expect(columns).toEqual([
			[
				'Help',
				[
					['FAQ', `${location.origin}/faq`, '', null],
					[
						'Report a bug',
						'https://github.com/sylent-dev/rust-ts-pathweaver/issues/new',
						'_blank',
						'Report a bug (opens in a new tab)'
					],
					[
						'Join us on Discord',
						'https://discord.gg/Jau2K9Fu8C',
						'_blank',
						'Join us on Discord (opens in a new tab)'
					]
				]
			],
			[
				'Legal',
				[
					['Legal notice', `${location.origin}/legal`, '', null],
					[
						'License AGPL 3.0',
						'https://github.com/sylent-dev/rust-ts-pathweaver#license',
						'_blank',
						'License AGPL 3.0 (opens in a new tab)'
					]
				]
			],
			[
				'Project',
				[
					[
						'Source code',
						'https://github.com/sylent-dev/rust-ts-pathweaver',
						'_blank',
						'Source code (opens in a new tab)'
					],
					["What's next", 'a button']
				]
			],
			[
				'Other tools',
				[
					[
						'Exile Market',
						'https://exile-market.sylent.tools/',
						'_blank',
						'Exile Market (opens in a new tab)'
					]
				]
			]
		]);
	});

	it("opens the box of What's next from its link", async () => {
		await foot.getByRole('button', { name: "What's next" }).click();

		await expect.element(page.getByRole('dialog', { name: "What's next" })).toBeVisible();
	});

	it('says the notice of Grinding Gear Games on one line, the name of the site and its author on its right', async () => {
		const notice = foot.getByText(
			"This product isn't affiliated with or endorsed by Grinding Gear Games in any way."
		);
		const author = foot.getByRole('link', { name: 'by Sylent (opens in a new tab)' });

		await expect.element(notice).toBeVisible();
		await expect.element(author).toHaveAttribute('href', 'https://sylent.art');
		const noticeBox = notice.element().getBoundingClientRect();
		const authorBox = author.element().getBoundingClientRect();
		const nameBox = foot.getByText('Pathweaver').element().getBoundingClientRect();
		expect(noticeBox.height).toBeLessThan(25);
		expect(authorBox.left).toBeGreaterThan(noticeBox.right);
		expect(nameBox.bottom).toBeLessThanOrEqual(authorBox.top);
		expect(Math.abs(authorBox.bottom - noticeBox.bottom)).toBeLessThan(3);
	});

	it('holds its four columns, its notice and its name in the narrowest window, without overflowing', () => {
		const element = foot.element();

		expect(element.scrollWidth).toBe(element.clientWidth);
	});

	it('draws the mark in a watermark where its rule lays it, cut by the bottom edge', async () => {
		const element = foot.element();
		// Drawn once the foot is measured.
		await expect.poll(() => element.querySelector('svg')).not.toBeNull();
		const mark = element.querySelector('svg');
		const footBox = element.getBoundingClientRect();
		const markBox = mark?.getBoundingClientRect();
		const place = markPlaceOnPaper({
			widthPixels: element.clientWidth,
			heightPixels: element.clientHeight
		});
		expect(
			markBox && [markBox.left - footBox.left, markBox.top - footBox.top, markBox.width]
		).toEqual(
			[place.leftPixels, place.topPixels, place.sidePixels].map((value) => expect.closeTo(value, 1))
		);
		expect(markBox?.bottom).toBeGreaterThan(footBox.bottom);
	});

	it('draws its paper on the tile and from the crossing that its mark is laid on', () => {
		const paper = getComputedStyle(foot.element(), '::before');
		const [tile = ''] = paper.maskSize.split(',');
		const [start = ''] = paper.maskPosition.split(',');

		expect([tile.trim().split(' ').map(Number.parseFloat), start.trim()]).toEqual([
			[PAPER_TRIANGLE_PIXELS, expect.closeTo(2 * PAPER_ROW_PIXELS, 2)],
			`${PAPER_LEFT_PIXELS}px 0px`
		]);
	});

	it('is no layer of its own, so that the page above lays its paper and its fluid over its shade', () => {
		const style = getComputedStyle(foot.element());

		expect([
			style.isolation,
			style.zIndex,
			style.containerType,
			style.opacity,
			style.transform,
			style.filter
		]).toEqual(['auto', 'auto', 'normal', '1', 'none', 'none']);
	});
});
