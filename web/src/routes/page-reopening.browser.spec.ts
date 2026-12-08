// The home page at the next visit, in a file of its own: the last visit of the page opens the
// open builds again once in its lifetime, which the other files of the home page have already
// done before their first test; then the page reads the library, which holds a build.

import { flushSync } from 'svelte';
import { afterEach, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import '#lib/style/tokens.css';
import '#lib/style/base.css';
import { lastVisit } from '#lib/library/last-visit.svelte.ts';
import { clearIndexedDbStorage, openIndexedDbStorage } from '#lib/library/library-storage.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import Page from './+page.svelte';

afterEach(async () => {
	unmountEveryComponent();
	lastVisit.stopKeeping();
	await resetPageState();
});

it('shows nothing until the open builds open again and the library is read, then the library when no build was open', async () => {
	await page.viewport(1280, 900);
	await clearIndexedDbStorage();
	const storage = await openIndexedDbStorage();
	await storage.writeBuild({
		contentKey: 'kept',
		bytes: new TextEncoder().encode('{ "name": "Kept" }'),
		fileName: 'Kept.build',
		openedAtMs: 1_000
	});
	mountForTest(Page, { target: document.body });
	flushSync();
	const whileReopening = document.body.innerText.trim();

	await lastVisit.reopenOnce();
	flushSync();

	expect(whileReopening).toBe('');
	await expect.element(page.getByRole('heading', { name: 'My library', level: 1 })).toBeVisible();
	await expect.element(page.getByRole('button', { name: /Kept/ })).toBeVisible();
	await expect
		.element(page.getByRole('navigation', { name: 'Open builds' }))
		.not.toBeInTheDocument();
});
