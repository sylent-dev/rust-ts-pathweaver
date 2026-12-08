// A page on the paper of the site in a real browser: the line « Pathweaver is free. » above
// everything; its top, the brand and the links of the site,
// the brand leading back to the home page but on the home page itself; the page under its top; the
// foot under it, at the bottom of the window when the page is short; the paper lit around files
// dragged over it, wherever the page is scrolled.

import { createRawSnippet, flushSync } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { fileDrop } from '#lib/page/file-drop.svelte.ts';
import '#lib/style/tokens.css';
import '#lib/style/base.css';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { followInPlace } from '#lib/page/followed-link.test-helper.ts';
import { openedBuild } from '#lib/page/opened-build.test-helper.ts';
import { openBuilds } from '#lib/page/open-builds.svelte.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import { tokenColour } from '#lib/style/token-colour.test-helper.ts';
import PaperPage from './PaperPage.svelte';

/** A page shorter than the window, a heading that names itself. */
const shortPage = createRawSnippet(() => ({ render: () => '<h1>The page</h1>' }));

/** A page longer than the window. */
const longPage = createRawSnippet(() => ({
	render: () => '<h1 style="height: 2000px">The long page</h1>'
}));

function mountPage(brand: 'home-name' | 'link-home', content = shortPage, current?: 'faq'): void {
	mountForTest(PaperPage, { target: document.body, props: { brand, children: content, current } });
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
		).toEqual(['FAQ', 'Report a bug', "What's next"]);
		await expect.element(page.getByRole('contentinfo')).toBeInTheDocument();
	});

	it('draws the line « Pathweaver is free. » above everything, its link to Ko-fi in a new tab', async () => {
		mountPage('link-home');
		const line = page.getByRole('complementary', { name: 'Support' });
		const link = line.getByRole('link');

		await expect.element(line).toBeVisible();
		expect([
			line.element().textContent.replace(/\s+/g, ' ').trim(),
			line.element().parentElement?.firstElementChild === line.element(),
			line.element().nextElementSibling === main.element(),
			link.element().getAttribute('href'),
			link.element().getAttribute('target'),
			link.element().getAttribute('aria-label'),
			getComputedStyle(link.element()).color,
			getComputedStyle(line.element()).backgroundColor
		]).toEqual([
			'Pathweaver is free. Support it on Ko-fi',
			true,
			true,
			'https://ko-fi.com/sylentdev',
			'_blank',
			'Support it on Ko-fi (opens in a new tab)',
			tokenColour('--accent'),
			tokenColour('--shade-deep')
		]);
	});

	it('leads to the FAQ in place from its top, in the colour of the frame of the logo', async () => {
		mountPage('link-home');
		const faq = main.getByRole('navigation').getByRole('link', { name: 'FAQ', exact: true });

		await expect.element(faq).toHaveAttribute('href', '/faq');
		await expect.element(faq).not.toHaveAttribute('target');
		await expect.element(faq).not.toHaveAttribute('aria-current');
		expect(getComputedStyle(faq.element()).color).toBe(tokenColour('--accent'));
	});

	it('draws the FAQ at its top in the colour of the text while it is the page shown', async () => {
		mountPage('link-home', shortPage, 'faq');
		const faq = main.getByRole('navigation').getByRole('link', { name: 'FAQ', exact: true });

		await expect.element(faq).toHaveAttribute('aria-current', 'page');
		expect(getComputedStyle(faq.element()).color).toBe(tokenColour('--text'));
	});

	it('lays its foot at the bottom of the window when the page is short, the page taking the height it leaves', async () => {
		await page.viewport(1000, 800);
		mountPage('link-home');
		const foot = page.getByRole('contentinfo').element().getBoundingClientRect();

		expect([
			document.documentElement.scrollHeight,
			foot.bottom,
			main.element().getBoundingClientRect().bottom
		]).toEqual([800, 800, foot.top]);
	});

	it('lays its foot under the page, at the bottom of its scroll, when the page is long', async () => {
		await page.viewport(1000, 800);
		mountPage('link-home', longPage);
		const foot = page.getByRole('contentinfo');

		await expect.element(foot).not.toBeInViewport();
		expect(foot.element().getBoundingClientRect().top).toBe(
			main.element().getBoundingClientRect().bottom
		);
	});

	it('leads back to the home page from its brand, the library while a build is open', async () => {
		openBuilds.open(openedBuild('ember'));
		mountPage('link-home');
		const brand = main.getByRole('link', { name: 'Pathweaver' });

		await followInPlace(brand);

		await expect.element(brand).toHaveAttribute('href', '/');
		expect([openBuilds.current, openBuilds.all.length]).toEqual([undefined, 1]);
	});

	it('names the home page with its brand, without a link to itself', async () => {
		mountPage('home-name');

		await expect.element(main.getByText('Pathweaver')).toBeVisible();
		await expect.element(main.getByRole('link', { name: 'Pathweaver' })).not.toBeInTheDocument();
	});

	it('lights its paper around the files dragged over it, from its corner, scrolled to its foot', async () => {
		await page.viewport(1000, 600);
		mountPage('link-home', longPage);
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
		]).toEqual([
			`${300 - corner.left}px`,
			`${200 - corner.top}px`,
			'block',
			expect.closeTo(corner.height + 160, 2)
		]);
	});
});
