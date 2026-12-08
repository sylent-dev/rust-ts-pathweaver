// The box of Download .build in a real browser (specs.md, Downloading a build): opened under the
// header at each download, the folder of the system of the browser first, the other a click away,
// copied as in the FAQ; closed by a second click on the file, Esc or a click outside.

import { flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import BuildHeader from '#lib/build/BuildHeader.svelte';
import BuildPage from '#lib/build/BuildPage.svelte';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { openedBuild } from '#lib/page/opened-build.test-helper.ts';
import { hearClick, hearKey } from '#lib/page/page-events.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import '#lib/style/tokens.css';
import '#lib/style/base.css';

const WINDOWS = String.raw`%USERPROFILE%\Documents\My Games\Path of Exile 2\BuildPlanner`;
const LINUX =
	'~/.local/share/Steam/steamapps/compatdata/2694490/pfx/drive_c/users/steamuser/Documents/My Games/Path of Exile 2/BuildPlanner';

const WINDOWS_BROWSER =
	'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:146.0) Gecko/20100101 Firefox/146.0';
const LINUX_BROWSER =
	'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/143.0 Safari/537.36';

/** The links the page clicked to download a file. */
let downloads: string[] = [];

beforeEach(async () => {
	await page.viewport(1280, 900);
	downloads = [];
	vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
		this: HTMLAnchorElement
	) {
		downloads.push(this.download);
	});
	document.addEventListener('click', hearClick);
	document.addEventListener('keydown', hearKey);
});

afterEach(async () => {
	unmountEveryComponent();
	await resetPageState();
	document.removeEventListener('click', hearClick);
	document.removeEventListener('keydown', hearKey);
	vi.restoreAllMocks();
});

/** The header of a build, in a browser of this user agent, without its box at first. */
function header(userAgent: string): HTMLElement {
	vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent);
	mountForTest(BuildHeader, { target: document.body, props: { build: openedBuild('key') } });
	flushSync();
	const headerElement = document.querySelector('header');
	if (headerElement === null) {
		throw new Error('no header');
	}
	return headerElement;
}

const file = page.getByRole('button', { name: /Download \.build/ });

/** The box, none while it is closed. */
function box(): HTMLElement | null {
	return document.querySelector('[role="dialog"]');
}

/** The folder the box shows, its system pressed on the switch and the note under it. */
function shownFolder(): [string | undefined, string[], string | undefined] {
	const pressed = [...(box()?.querySelectorAll('[aria-pressed="true"]') ?? [])];
	return [
		box()?.querySelector('code')?.textContent ?? undefined,
		pressed.map((button) => button.textContent?.trim() ?? ''),
		box()?.querySelector('.note')?.textContent ?? undefined
	];
}

describe('the box of Download .build', () => {
	it('opens 3 pixels under the header, against its right edge, as the file downloads', async () => {
		const headerElement = header(WINDOWS_BROWSER);
		await file.click();

		const headerBounds = headerElement.getBoundingClientRect();
		const boxBounds = box()?.getBoundingClientRect();
		expect([
			downloads,
			boxBounds && boxBounds.top - headerBounds.bottom,
			boxBounds && headerBounds.right - boxBounds.right,
			// Its width as laid out: it grows from 85 % as it opens.
			box()?.offsetWidth,
			box()?.querySelector('.head > span')?.textContent,
			box()?.querySelector('.foot')?.textContent,
			file.element().getAttribute('aria-expanded'),
			file.element().getAttribute('aria-controls') === box()?.id
		]).toEqual([
			['A build of the tests.build'],
			3,
			16,
			440,
			'Where the game reads it',
			'The game watches this folder: a file put there shows in its Build Planner.',
			'true',
			true
		]);
	});

	it('shows first the folder of the system of the browser: Linux on Linux, Windows otherwise', async () => {
		header(WINDOWS_BROWSER);
		await file.click();
		const onWindows = shownFolder();
		await file.click();
		unmountEveryComponent();

		header(LINUX_BROWSER);
		await file.click();

		expect([onWindows, shownFolder()]).toEqual([
			[WINDOWS, ['Windows'], undefined],
			[
				LINUX,
				['Linux'],
				'Is the game in another Steam library? Start the same path from the folder of that library.'
			]
		]);
	});

	it('shows the folder of the other system at a click on its name, the box left open', async () => {
		header(WINDOWS_BROWSER);
		await file.click();
		await page.getByRole('button', { name: 'Linux', exact: true }).click();

		expect([shownFolder()[0], shownFolder()[1], downloads.length]).toEqual([LINUX, ['Linux'], 1]);
	});

	it('copies the folder shown, as the FAQ does, a screen reader hearing it', async () => {
		const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
		header(LINUX_BROWSER);
		await file.click();
		await page.getByRole('button', { name: 'Copy the folder of Linux' }).click();

		expect(writeText.mock.calls).toEqual([[LINUX]]);
		await expect.element(page.getByRole('status')).toHaveTextContent('Folder copied');
		expect(box()?.querySelector('.copy span')?.textContent?.trim()).toBe('Copied');
	});

	it('closes at a second click on the file, without downloading it again', async () => {
		header(WINDOWS_BROWSER);
		await file.click();
		await file.click();

		expect([box(), downloads.length, file.element().getAttribute('aria-expanded')]).toEqual([
			null,
			1,
			'false'
		]);
	});

	it('closes at Esc and at a click outside it, never at a click inside it', async () => {
		header(WINDOWS_BROWSER);
		await file.click();
		await userEvent.keyboard('{Escape}');
		const afterEsc = box();

		await file.click();
		box()?.querySelector<HTMLElement>('.foot')?.click();
		const afterAClickInside = box() !== null;
		document.body.click();
		flushSync();

		expect([afterEsc, afterAClickInside, box(), downloads.length]).toEqual([null, true, null, 2]);
	});

	it('hangs over the level band and the tabs of the page of a build', async () => {
		vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(LINUX_BROWSER);
		mountForTest(BuildPage, { target: document.body, props: { build: openedBuild('key') } });
		flushSync();
		await file.click();
		await Promise.all(
			box()
				?.getAnimations()
				.map((animation) => animation.finished) ?? []
		);

		// The middle of the box, over the level band, and its foot, over the tabs.
		const bounds = box()?.getBoundingClientRect();
		const points = bounds
			? [bounds.top + 20, bounds.bottom - 8].map((y) =>
					document.elementFromPoint(bounds.left + bounds.width / 2, y)
				)
			: [];
		expect(points.map((element) => box()?.contains(element ?? null))).toEqual([true, true]);
	});
});
