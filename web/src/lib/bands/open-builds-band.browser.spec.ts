// The band of the open builds in a real browser: a tab shows its build, its close button closes it
// and puts the keyboard on the tab of the build shown then; + chooses files; « +N ▾ » lists the
// builds without a tab.

import { flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import '#lib/style/tokens.css';
import '#lib/style/base.css';
import { openBuilds } from '#lib/page/open-builds.svelte.ts';
import { opening } from '#lib/page/opening.svelte.ts';
import { hearKey } from '#lib/page/page-events.ts';
import { popup } from '#lib/page/popup.svelte.ts';
import { filesTransfer } from '#lib/page/dropped-files.test-helper.ts';
import { openedBuild } from '#lib/page/opened-build.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import OpenBuildsBand from './OpenBuildsBand.svelte';

beforeEach(async () => {
	await page.viewport(1280, 900);
	for (const key of ['Ember', 'Frost', 'Storm']) {
		openBuilds.open(openedBuild(key));
	}
	mountForTest(OpenBuildsBand, { target: document.body });
	flushSync();
});

afterEach(async () => {
	await commands.setMotion('no-preference');
	unmountEveryComponent();
	await resetPageState();
});

/** The names of the tabs, in their order, the one shown marked by a star. */
function tabNames(): string[] {
	return [...document.querySelectorAll<HTMLButtonElement>('nav button[aria-current]')].map(
		(button) =>
			`${button.textContent.trim()}${button.getAttribute('aria-current') === 'true' ? '*' : ''}`
	);
}

describe('the band of the open builds', () => {
	it('draws a tab per open build, in their order, the last opened shown', () => {
		expect(tabNames()).toEqual(['Ember', 'Frost', 'Storm*']);
	});

	it('shows the build of a tab clicked', async () => {
		await page.getByRole('button', { name: 'Frost', exact: true }).click();

		expect([openBuilds.current?.contentKey, tabNames()]).toEqual([
			'Frost',
			['Ember', 'Frost*', 'Storm']
		]);
	});

	it('closes the build shown, the keyboard on the tab of the build before it, the last', async () => {
		await page.getByRole('button', { name: 'Close Storm' }).click();

		await expect.poll(() => document.activeElement?.textContent.trim()).toBe('Frost');
		expect(tabNames()).toEqual(['Ember', 'Frost*']);
	});

	it('closes a build not shown, the build shown kept, the keyboard on its tab', async () => {
		await page.getByRole('button', { name: 'Close Ember' }).click();

		await expect.poll(() => document.activeElement?.textContent.trim()).toBe('Storm');
		expect(tabNames()).toEqual(['Frost', 'Storm*']);
	});

	it('opens the chooser of files, several at once, on a click of +', async () => {
		const click = vi.spyOn(chooser(), 'click').mockImplementation(() => {});

		await page.getByRole('button', { name: 'Open .build files' }).click();

		expect([click.mock.calls.length, chooser().multiple]).toEqual([1, true]);
	});

	it('opens the builds chosen with +, the last shown', async () => {
		const input = chooser();
		input.files = filesTransfer([
			new File(['{ "name": "Venom" }'], 'venom.build'),
			new File(['{ "name": "Blood" }'], 'blood.build')
		]).files;
		input.dispatchEvent(new Event('change', { bubbles: true }));
		await opening.open([]);
		flushSync();

		expect(tabNames()).toEqual(['Ember', 'Frost', 'Storm', 'Venom', 'Blood*']);
	});
});

describe('« +N ▾ »', () => {
	/**
	 * Six builds in a window of 900 pixels: four tabs, two in the menu. Each build opened takes the
	 * place of the last tab, so that the menu holds Blood and Venom.
	 */
	async function sixInNarrowWindow(): Promise<void> {
		await page.viewport(900, 600);
		for (const key of ['Venom', 'Blood', 'Ash']) {
			openBuilds.open(openedBuild(key));
		}
		openBuilds.show('Ember');
		await expect.poll(tabNames).toEqual(['Ember*', 'Frost', 'Storm', 'Ash']);
	}

	it('lists the builds without a tab, in the order of the band', async () => {
		await sixInNarrowWindow();

		await page.getByRole('button', { name: '+2 more builds' }).click();

		await expect.element(page.getByRole('list')).toHaveTextContent(/^\s*Blood\s*Venom\s*$/);
		expect(page.getByRole('button', { name: '+2 more builds' }).element()).toHaveAttribute(
			'aria-expanded',
			'true'
		);
	});

	it('hangs its menu 3 pixels under « +N ▾ », at its right edge, 300 pixels wide', async () => {
		// Without its pop, which grows it from a smaller size.
		await commands.setMotion('reduce');
		await sixInNarrowWindow();
		const trigger = page.getByRole('button', { name: '+2 more builds' });
		await trigger.click();
		const triggerBox = trigger.element().getBoundingClientRect();
		const menu = page.getByRole('list').element().getBoundingClientRect();

		expect([menu.top - triggerBox.bottom, triggerBox.right - menu.right, menu.width]).toEqual([
			3, 0, 300
		]);
	});

	it('gives a build chosen the place of the last tab, the keyboard on it, the menu closed', async () => {
		await sixInNarrowWindow();
		await page.getByRole('button', { name: '+2 more builds' }).click();

		await page.getByRole('button', { name: 'Blood' }).click();

		await expect.poll(() => document.activeElement?.textContent.trim()).toBe('Blood');
		expect([tabNames(), popup.openName]).toEqual([
			['Ember', 'Frost', 'Storm', 'Blood*'],
			undefined
		]);
	});

	it('gives the keyboard back to « +N ▾ » on Esc from a build of its menu', async () => {
		await sixInNarrowWindow();
		document.addEventListener('keydown', hearKey);
		try {
			await page.getByRole('button', { name: '+2 more builds' }).click();
			page.getByRole('button', { name: 'Blood' }).element().focus();

			await userEvent.keyboard('{Escape}');

			expect([document.activeElement?.getAttribute('aria-label'), popup.openName]).toEqual([
				'+2 more builds',
				undefined
			]);
		} finally {
			document.removeEventListener('keydown', hearKey);
		}
	});

	it('leaves the page with its menu closed once every tab fits', async () => {
		await sixInNarrowWindow();
		await page.getByRole('button', { name: '+2 more builds' }).click();

		await page.viewport(1280, 600);

		await expect.element(page.getByRole('button', { name: /more builds/ })).not.toBeInTheDocument();
		expect(popup.openName).toBeUndefined();
	});
});

/** The chooser of files + opens. */
function chooser(): HTMLInputElement {
	const input = document.querySelector('nav input[type="file"]');
	if (!(input instanceof HTMLInputElement)) {
		throw new Error('the band has no chooser of files');
	}
	return input;
}
