// The home page while the open builds of the last visit open again, in a file of its own: the
// last visit of the page opens them again once in its lifetime, which the other files of the home
// page have already done before their first test.

import { flushSync } from 'svelte';
import { afterEach, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import '#lib/style/tokens.css';
import '#lib/style/base.css';
import { lastVisit } from '#lib/library/last-visit.svelte.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import Page from './+page.svelte';

afterEach(async () => {
	unmountEveryComponent();
	lastVisit.stopKeeping();
	await resetPageState();
});

it('shows neither the first visit nor a build until the open builds open again', async () => {
	await page.viewport(1280, 900);
	mountForTest(Page, { target: document.body });
	flushSync();
	const whileReopening = document.body.innerText.trim();

	await lastVisit.reopenOnce();
	flushSync();

	expect(whileReopening).toBe('');
	await expect.element(page.getByText('Paste JSON')).toBeVisible();
});
