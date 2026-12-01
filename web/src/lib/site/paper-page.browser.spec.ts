// A page on the paper of the site in a real browser: its top, the brand and the links of the site,
// the brand leading back to the home page but on the home page itself; the page under its top; the
// foot under it.

import { createRawSnippet, flushSync } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import '#lib/style/tokens.css';
import '#lib/style/base.css';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import PaperPage from './PaperPage.svelte';

/** The page under the top, a heading that names itself. */
const children = createRawSnippet(() => ({ render: () => '<h1>The page</h1>' }));

function mountPage(brand: 'home-name' | 'link-home'): void {
	mountForTest(PaperPage, { target: document.body, props: { brand, children } });
	flushSync();
}

afterEach(async () => {
	unmountEveryComponent();
	await resetPageState();
});

const main = page.getByRole('main');

describe('a page on the paper of the site', () => {
	it('draws the brand and the links of the site at its top, the page under them, the foot under it', async () => {
		mountPage('link-home');

		await expect.element(main.getByRole('heading', { name: 'The page' })).toBeVisible();
		expect(
			[...main.getByRole('navigation').element().querySelectorAll('a, button')].map(
				(link) => link.textContent
			)
		).toEqual(['Report a bug', "What's next"]);
		await expect.element(page.getByRole('contentinfo')).toBeInTheDocument();
	});

	it('leads back to the home page from its brand', async () => {
		mountPage('link-home');

		await expect
			.element(main.getByRole('link', { name: 'Pathweaver' }))
			.toHaveAttribute('href', '/');
	});

	it('names the home page with its brand, without a link to itself', async () => {
		mountPage('home-name');

		await expect.element(main.getByText('Pathweaver')).toBeVisible();
		await expect.element(main.getByRole('link', { name: 'Pathweaver' })).not.toBeInTheDocument();
	});
});
