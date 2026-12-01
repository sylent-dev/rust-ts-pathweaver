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

	it('says under the zone that nothing leaves the browser, on the first screen', async () => {
		const stays = main.getByText('Your builds stay in this browser. Nothing is sent anywhere.');

		await expect.element(stays).toBeInViewport();
		expect(stays.element().getBoundingClientRect().top).toBeGreaterThan(
			page.getByRole('button', { name: 'The zone' }).element().getBoundingClientRect().bottom
		);
		expect(document.body.textContent).not.toContain('Mobalytics');
	});

	it('draws the foot of the site under the page, at the bottom of its scroll', async () => {
		const foot = page.getByRole('contentinfo');

		await expect.element(foot).not.toBeInViewport();
		expect(foot.element().getBoundingClientRect().top).toBeCloseTo(
			main.element().getBoundingClientRect().bottom,
			0
		);
		foot.element().scrollIntoView();
		await expect.element(foot).toBeInViewport({ ratio: 1 });
	});

	it('runs its paper and its fluid on over the fade at the top of the foot', () => {
		const pageBox = main.element().getBoundingClientRect();
		const paper = getComputedStyle(main.element(), '::before');
		const fluid = main.element().querySelector('canvas')?.getBoundingClientRect();

		expect([Number.parseFloat(paper.height), fluid?.height]).toEqual([
			pageBox.height + 160,
			pageBox.height + 160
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
