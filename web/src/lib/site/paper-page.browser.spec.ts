// A page on the paper of the site in a real browser: its top, the brand and the links of the site,
// the brand leading back to the home page but on the home page itself; the page under its top; the
// foot under it; the paper lit around files dragged over it, wherever the page is scrolled.

import { createRawSnippet, flushSync } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { fileDrop } from '#lib/page/file-drop.svelte.ts';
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

	it('lights its paper around the files dragged over it, from its corner, scrolled to its foot', async () => {
		await page.viewport(1000, 600);
		mountPage('link-home');
		const element = main.element();
		window.scrollTo(0, document.documentElement.scrollHeight);
		const files = new DataTransfer();
		files.items.add(new File(['{}'], 'Ember.build'));

		// The page lit as the layout hears files entering it.
		fileDrop.enter(new DragEvent('dragenter', { dataTransfer: files }));
		element.dispatchEvent(
			new DragEvent('dragover', { bubbles: true, dataTransfer: files, clientX: 300, clientY: 200 })
		);
		flushSync();

		const corner = element.getBoundingClientRect();
		expect(corner.top).toBeLessThan(0);
		const lit = getComputedStyle(element, '::after');
		expect([
			element.style.getPropertyValue('--x'),
			element.style.getPropertyValue('--y'),
			lit.display,
			Number.parseFloat(lit.height)
		]).toEqual([`${300 - corner.left}px`, `${200 - corner.top}px`, 'block', corner.height + 160]);
	});
});
