// The folders of the game in a real browser (specs.md, Window layout: the FAQ): one a system, its
// name over it, cut after a slash only; the icon that copies it, a word rising from it, « Copied »
// or « Copy failed », replaced by a new click, and what a screen reader hears.

import { flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { commands, page } from 'vitest/browser';
import '#lib/style/tokens.css';
import '#lib/style/base.css';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import GameFolders from './GameFolders.svelte';

const WINDOWS = String.raw`%USERPROFILE%\Documents\My Games\Path of Exile 2\BuildPlanner`;
const LINUX =
	'~/.local/share/Steam/steamapps/compatdata/2694490/pfx/drive_c/users/steamuser/Documents/My Games/Path of Exile 2/BuildPlanner';

beforeEach(async () => {
	await page.viewport(1280, 900);
	await commands.setMotion('no-preference');
	mountForTest(GameFolders, { target: document.body });
	flushSync();
});

afterEach(async () => {
	unmountEveryComponent();
	await resetPageState();
});

const copyWindows = page.getByRole('button', { name: 'Copy the folder of Windows' });

/** The words rising over the icons. */
function words(): [string, string][] {
	return [...document.querySelectorAll('button span')].map((word) => [
		word.textContent,
		getComputedStyle(word).color
	]);
}

/** The colour a token of the style computes to, as an element of the page draws it. */
function colourOf(token: string): string {
	const probe = document.createElement('span');
	probe.style.color = `var(${token})`;
	document.body.append(probe);
	const colour = getComputedStyle(probe).color;
	probe.remove();
	return colour;
}

describe('the folders of the game', () => {
	it('names each system over its folder, the note of another Steam library under Linux', () => {
		const folders = [...document.querySelectorAll('li')].map((folder) =>
			[...folder.querySelectorAll('span, code')].map((part) => part.textContent)
		);

		expect(folders).toEqual([
			['Windows', WINDOWS],
			[
				'Linux',
				LINUX,
				'Is the game in another Steam library? Start the same path from the folder of that library.'
			]
		]);
	});

	it('lets a folder break after its slashes only', () => {
		const code = document.querySelectorAll('code')[1];
		const breaks = [...(code?.childNodes ?? [])]
			.map((node) =>
				node instanceof HTMLElement ? '|' : node.nodeType === Node.TEXT_NODE ? node.textContent : ''
			)
			.join('');

		expect(breaks).toBe(LINUX.replaceAll('/', '/|'));
	});

	it('copies a folder, « Copied » rising over its icon in the blue, a screen reader hearing it', async () => {
		const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();

		await copyWindows.click();

		expect(writeText.mock.calls).toEqual([[WINDOWS]]);
		await expect.element(page.getByRole('status')).toHaveTextContent('Folder copied');
		expect(words()).toEqual([['Copied', colourOf('--accent')]]);
	});

	it('says « Copy failed » in the red when the browser refuses the clipboard', async () => {
		vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(
			new DOMException('', 'NotAllowedError')
		);

		await copyWindows.click();

		await expect.element(page.getByRole('status')).toHaveTextContent('Copy failed');
		expect(words()).toEqual([['Copy failed', colourOf('--error')]]);
	});

	it('replaces the word still shown by a new click, of either folder', async () => {
		vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();

		await copyWindows.click();
		const first = document.querySelector('button span');
		await copyWindows.click();
		await page.getByRole('button', { name: 'Copy the folder of Linux' }).click();

		expect([words().length, document.querySelector('button span') === first]).toEqual([1, false]);
		expect(document.querySelectorAll('button')[1]?.querySelector('span')?.textContent).toBe(
			'Copied'
		);
	});

	it('takes the word away once it has risen and faded, in 0.9 s', async () => {
		vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();

		await copyWindows.click();
		const [rise] = document.querySelector('button span')?.getAnimations() ?? [];

		expect([
			rise?.effect?.getTiming().duration,
			rise instanceof CSSAnimation && rise.animationName.endsWith('rise')
		]).toEqual([900, true]);
		await expect.poll(() => words()).toEqual([]);
	});

	it('shows the word in place when the system asks for less motion', async () => {
		await commands.setMotion('reduce');
		vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();

		await copyWindows.click();
		const [still] = document.querySelector('button span')?.getAnimations() ?? [];

		expect(still instanceof CSSAnimation && still.animationName.endsWith('shown-in-place')).toBe(
			true
		);
	});

	it('names the icon to copy in its tooltip', async () => {
		await expect.element(copyWindows).toHaveAttribute('title', 'Copy the folder');
	});
});
