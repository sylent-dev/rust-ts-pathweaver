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
import { tokenColour } from '#lib/style/token-colour.test-helper.ts';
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

describe('the folders of the game', () => {
	it('names each system over its folder, the note of another Steam library under Linux', () => {
		const folders = [...document.querySelectorAll('li')].map((folder) =>
			[...folder.querySelectorAll(':scope > span, code')].map((part) => part.textContent)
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

	it('lets a folder break after its slashes only, never at a space inside a name', () => {
		const code = document.querySelectorAll('code')[1];
		const breaks = [...(code?.querySelectorAll('span, wbr') ?? [])]
			.map((node) => (node.tagName === 'WBR' ? '|' : node.textContent))
			.join('');
		const list = document.querySelector('ul');
		if (list) {
			list.style.width = '330px';
		}

		expect([
			breaks,
			[...(code?.querySelectorAll('span') ?? [])].every(
				(piece) => piece.getClientRects().length === 1
			),
			(code?.getClientRects()[0]?.height ?? 0) > 60
		]).toEqual([LINUX.replaceAll('/', '/|'), true, true]);
	});

	it('copies a folder, « Copied » rising over its icon in the blue, a screen reader hearing it', async () => {
		const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();

		await copyWindows.click();

		expect(writeText.mock.calls).toEqual([[WINDOWS]]);
		await expect.element(page.getByRole('status')).toHaveTextContent('Folder copied');
		expect(words()).toEqual([['Copied', tokenColour('--accent')]]);
	});

	it('says « Copy failed » in the red when the browser refuses the clipboard', async () => {
		vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(
			new DOMException('', 'NotAllowedError')
		);

		await copyWindows.click();

		await expect.element(page.getByRole('status')).toHaveTextContent('Copy failed');
		expect(words()).toEqual([['Copy failed', tokenColour('--error')]]);
	});

	it('replaces the word still shown by a new click on the same folder, its rise started again', async () => {
		vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();

		await copyWindows.click();
		const first = document.querySelector('button span');
		await copyWindows.click();
		const second = document.querySelector('button span');

		expect([
			words(),
			second === first,
			Number(second?.getAnimations()[0]?.currentTime) < 300
		]).toEqual([[['Copied', tokenColour('--accent')]], false, true]);
	});

	it('takes the word of a folder away as another is copied', async () => {
		vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();

		await copyWindows.click();
		await page.getByRole('button', { name: 'Copy the folder of Linux' }).click();

		expect(
			[...document.querySelectorAll('button')].map(
				(button) => button.querySelector('span')?.textContent
			)
		).toEqual([undefined, 'Copied']);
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
