// The first visit in a real browser (specs.md, Window layout): what it says around its zone, and the
// foot of the site under it.

import { createRawSnippet, flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import '#lib/style/tokens.css';
import '#lib/style/base.css';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import FirstVisit from './FirstVisit.svelte';

/** The zone given to the page, a button that names itself. */
const zone = createRawSnippet(() => ({ render: () => '<button>The zone</button>' }));

beforeEach(async () => {
	await page.viewport(960, 900);
	mountForTest(FirstVisit, { target: document.body, props: { zone } });
	flushSync();
});

afterEach(async () => {
	unmountEveryComponent();
	await resetPageState();
});

/** The page, apart from its foot, which has links of its own. */
const main = page.getByRole('main');

describe('the first visit', () => {
	it('shows its title, the game named over it', async () => {
		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent('Weave your path to level 100');
		await expect.element(page.getByText('Path of Exile 2', { exact: true })).toBeVisible();
	});

	it('draws the zone it is given, with the three things a build shows around it', async () => {
		await expect.element(page.getByRole('button', { name: 'The zone' })).toBeVisible();
		const notes = main.getByRole('listitem').elements();
		expect(notes.map((note) => note.textContent)).toEqual([
			'The passive tree',
			'The skills',
			'The gear'
		]);
	});

	it('leads to a new issue on GitHub from Report a bug, in a new tab', async () => {
		const link = main.getByRole('link', { name: 'Report a bug (opens in a new tab)' });
		await expect.element(link).toHaveTextContent('Report a bug');
		await expect
			.element(link)
			.toHaveAttribute('href', 'https://github.com/sylent-dev/rust-ts-pathweaver/issues/new');
		await expect.element(link).toHaveAttribute('target', '_blank');
	});

	it("opens the box of What's next from its link", async () => {
		await main.getByRole('button', { name: "What's next" }).click();

		await expect.element(page.getByRole('dialog', { name: "What's next" })).toBeVisible();
	});

	it('says nothing under the zone of the sources of the files, nor that nothing leaves the browser', () => {
		expect(
			['Mobalytics', 'Your builds stay'].filter((text) => document.body.textContent.includes(text))
		).toEqual([]);
	});

	it('shows the foot of the site at the bottom of a window of 900 pixels, without a scroll', async () => {
		const foot = page.getByRole('contentinfo');

		// Its top falls between two pixels, which the ratio of toBeInViewport rounds under 1.
		await expect.element(foot).toBeVisible();
		expect(foot.element().getBoundingClientRect().top).toBeGreaterThan(0);
		expect([
			document.documentElement.scrollHeight,
			foot.element().getBoundingClientRect().bottom
		]).toEqual([900, 900]);
	});

	it('centres its title and its zone in the height its foot leaves it, under its top', () => {
		const title = main.element().querySelector('h1');
		const middle = [...main.element().children].find((child) => title && child.contains(title));
		const [first, last] = [middle?.firstElementChild, middle?.lastElementChild];
		if (!first || !last) {
			throw new Error('the first visit has no title and zone');
		}
		const pageBox = main.element().getBoundingClientRect();
		const blockMiddle =
			(first.getBoundingClientRect().top + last.getBoundingClientRect().bottom) / 2 - pageBox.top;

		// Between its top, 64 pixels, and the gap of 64 pixels over its foot: the middle of the page,
		// from its own top, under the line « Pathweaver is free. ».
		expect(blockMiddle).toBeCloseTo(pageBox.height / 2, 0);
	});

	it('runs its paper and its fluid on over the fade at the top of the foot', () => {
		const pageBox = main.element().getBoundingClientRect();
		const paper = getComputedStyle(main.element(), '::before');
		const fluid = main.element().querySelector('canvas')?.getBoundingClientRect();

		expect([Number.parseFloat(paper.height), fluid?.height]).toEqual([
			expect.closeTo(pageBox.height + 160, 2),
			expect.closeTo(pageBox.height + 160, 2)
		]);
	});

	it('keeps its notes beside the zone, never over it', async () => {
		const zoneBox = page
			.getByRole('button', { name: 'The zone' })
			.element()
			.getBoundingClientRect();
		const [tree, skills] = page
			.getByRole('listitem')
			.elements()
			.map((note) => note.getBoundingClientRect());
		expect(tree?.right).toBeLessThanOrEqual(zoneBox.left);
		expect(skills?.left).toBeGreaterThanOrEqual(zoneBox.right);
	});
});
