// The library on the home page in a real browser (specs.md, Window layout): shown while builds are
// open and none is, under the two bands, by the brand and My library of the band of the site; its
// strip to drop the files on, which Paste JSON turns into a field; the files it refuses said by
// the notice of the page; the keyboard on the strip once a close leaves no tab shown; the bin of a
// row, which asks, then removes the build for good; the status bar under it, in place of the foot
// of the site.

import { flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import '#lib/style/tokens.css';
import '#lib/style/base.css';
import { lastVisit } from '#lib/library/last-visit.svelte.ts';
import { library } from '#lib/library/library.ts';
import { libraryRows } from '#lib/library/library-rows.svelte.ts';
import { clearIndexedDbStorage } from '#lib/library/library-storage.ts';
import { fileDrop } from '#lib/page/file-drop.svelte.ts';
import { openBuilds } from '#lib/page/open-builds.svelte.ts';
import { opening } from '#lib/page/opening.svelte.ts';
import { followInPlace } from '#lib/page/followed-link.test-helper.ts';
import { filesTransfer, NOT_TEXT_FILE, pasteEvent } from '#lib/page/dropped-files.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import Page from './+page.svelte';

/** The library shown, a build open in its tab. */
beforeEach(async () => {
	await page.viewport(1280, 900);
	// As the layout does, which isn't mounted here: the library is empty, nothing opens again.
	await clearIndexedDbStorage();
	await lastVisit.reopenOnce();
	mountForTest(Page, { target: document.body });
	await opening.open([new File(['{ "name": "Ember" }'], 'ember.build')]);
	openBuilds.showNone();
	flushSync();
});

afterEach(async () => {
	unmountEveryComponent();
	await resetPageState();
});

/** The strip to drop the files on, by the words it shows at rest. */
const strip = () => page.getByRole('button', { name: /Add a build/ });

describe('the library', () => {
	it('is shown under the two bands, the build open kept in its tab, none the current one', async () => {
		await expect.element(page.getByRole('heading', { name: 'My library', level: 1 })).toBeVisible();
		await expect
			.element(strip())
			.toHaveTextContent(/^\s*Add a build\s+Drop \.build files here, or click to choose them\s*$/);
		await expect.element(page.getByRole('heading', { name: 'Ember' })).not.toBeInTheDocument();
		const tab = page
			.getByRole('navigation', { name: 'Open builds' })
			.getByRole('button', { name: /Ember/ })
			.first();
		await expect.element(tab).toHaveAttribute('aria-current', 'false');
		await expect
			.element(page.getByText('Your builds stay in this browser. Nothing is sent anywhere.'))
			.toBeVisible();
	});

	it('says beside its title how many builds it holds, once read', async () => {
		await opening.open([new File(['{ "name": "Frost" }'], 'frost.build')]);
		openBuilds.showNone();

		await expect.element(page.getByText('2 builds · the last opened first')).toBeVisible();
	});

	it('draws the status bar under it at the bottom of the window, without the foot of the site', async () => {
		const library = page.getByRole('main').element();
		const bar = page.getByRole('contentinfo', { name: 'Status bar' }).element();

		expect([
			Math.round(bar.getBoundingClientRect().top),
			Math.round(bar.getBoundingClientRect().bottom),
			document.querySelectorAll('footer').length
		]).toEqual([Math.round(library.getBoundingClientRect().bottom), 900, 1]);
	});

	it('lays the strip 84 pixels high and the button of Paste JSON against its right, the full height', async () => {
		const stripBox = strip().element().getBoundingClientRect();
		const pasteBox = page
			.getByRole('button', { name: 'Paste JSON' })
			.element()
			.getBoundingClientRect();

		expect([stripBox.height, pasteBox.left, pasteBox.top, pasteBox.height]).toEqual([
			84,
			stripBox.right,
			stripBox.top,
			84
		]);
	});

	it('says « Let go to open it » in the strip while files are over the page', async () => {
		fileDrop.enter(
			new DragEvent('dragenter', { dataTransfer: filesTransfer([new File([''], 'a.build')]) })
		);

		await expect
			.element(page.getByRole('button', { name: /Let go to open it/ }))
			.toHaveTextContent(/^\s*Let go to open it\s+1 file over the page\s*$/);
	});

	it('says the files it refuses in the notice of the page, never in the strip', async () => {
		await opening.open([NOT_TEXT_FILE]);

		await expect
			.element(page.getByRole('alert'))
			.toHaveTextContent("passive-tree.png isn't a text file");
		await expect
			.element(strip())
			.toHaveTextContent(/^\s*Add a build\s+Drop \.build files here, or click to choose them\s*$/);
		await expect.element(page.getByRole('heading', { name: 'My library' })).toBeVisible();
	});
});

describe('the rows of the library', () => {
	/** The row of a build, by its name. */
	const row = (name: string) => page.getByRole('listitem').getByRole('button', { name });

	it('list its builds, the last opened first', async () => {
		await opening.open([new File(['{ "name": "Frost" }'], 'frost.build')]);
		openBuilds.showNone();

		await expect
			.poll(() => [...document.querySelectorAll('li .name')].map((name) => name.textContent))
			.toEqual(['Frost', 'Ember']);
	});

	it('show the tab of a build open, at once, without opening it again', async () => {
		const [rowBefore] = libraryRows.rows;

		await row('Ember').click();

		await expect.element(page.getByRole('heading', { name: 'Ember', level: 1 })).toBeVisible();
		expect([openBuilds.all.length, libraryRows.rows]).toEqual([1, [rowBefore]]);
	});

	it('open a build that isn’t open, which becomes the first of the library', async () => {
		const later = Date.now() + 60_000;
		await opening.open([new File(['{ "name": "Frost" }'], 'frost.build')]);
		openBuilds.close(openBuilds.current?.contentKey ?? '');
		openBuilds.showNone();
		vi.spyOn(Date, 'now').mockReturnValue(later);

		await row('Frost').click();
		await opening.open([]);

		await expect.element(page.getByRole('heading', { name: 'Frost', level: 1 })).toBeVisible();
		expect(libraryRows.rows.map((kept) => [kept.name, kept.openedAtMs])).toEqual([
			['Frost', later],
			['Ember', expect.any(Number)]
		]);
	});
});

describe('the bin of a row', () => {
	/** The row of a build, by its name. */
	const rowNamed = (name: string) => page.getByRole('listitem').filter({ hasText: name });
	const bin = (name: string) =>
		rowNamed(name).getByRole('button', { name: 'Remove from the library' });
	/** The question a row that asks shows, then the words of its buttons. */
	const askingWords = (name: string) => {
		const row = rowNamed(name).element();
		return [row.querySelector('.question'), ...row.querySelectorAll('button')].map((part) =>
			part?.textContent.replaceAll(/\s+/g, ' ').trim()
		);
	};

	/** Opens Frost, then closes it: Frost first in the library, not open; Ember open, not shown. */
	async function withFrostClosed(): Promise<string> {
		await opening.open([new File(['{ "name": "Frost" }'], 'frost.build')]);
		const frostKey = openBuilds.current?.contentKey ?? '';
		openBuilds.close(frostKey);
		openBuilds.showNone();
		flushSync();
		return frostKey;
	}

	it('makes its row ask in its place, that the tab closes too when the build is open, the keyboard on Cancel', async () => {
		await bin('Ember').click();

		await expect
			.poll(() => askingWords('Ember'))
			.toEqual([
				'Remove “Ember” from the library for good? Its tab closes too.',
				'Remove',
				'Cancel'
			]);
		await expect
			.poll(() => document.activeElement)
			.toBe(page.getByRole('button', { name: 'Cancel' }).element());
	});

	it('of a build not open asks without a word of its tab', async () => {
		await withFrostClosed();

		await bin('Frost').click();

		await expect
			.poll(() => askingWords('Frost'))
			.toEqual(['Remove “Frost” from the library for good?', 'Remove', 'Cancel']);
	});

	it('asks one row at a time', async () => {
		await withFrostClosed();

		await bin('Frost').click();
		await bin('Ember').click();

		await expect.element(page.getByRole('button', { name: 'Remove', exact: true })).toBeVisible();
		await expect.element(bin('Frost')).toBeVisible();
	});

	it('stops asking on Cancel and on Esc, the keyboard back on the bin, the build kept', async () => {
		await bin('Ember').click();
		await page.getByRole('button', { name: 'Cancel' }).click();

		await expect.poll(() => document.activeElement).toBe(bin('Ember').element());

		await userEvent.keyboard('{Enter}');
		await expect.element(page.getByRole('button', { name: 'Cancel' })).toBeVisible();
		await userEvent.keyboard('{Escape}');

		await expect.poll(() => document.activeElement).toBe(bin('Ember').element());
		expect([libraryRows.rows.length, openBuilds.all.length]).toEqual([1, 1]);
	});

	it('removes the build for good on Remove, its tab closed, the keyboard on the row after it', async () => {
		const frostKey = await withFrostClosed();
		const emberKey = openBuilds.all[0]?.contentKey ?? '';
		await opening.open([new File(['{ "name": "Dusk" }'], 'dusk.build')]);
		openBuilds.close(openBuilds.current?.contentKey ?? '');
		openBuilds.showNone();
		flushSync();

		await bin('Frost').click();
		await page.getByRole('button', { name: 'Remove', exact: true }).click();

		await expect
			.poll(() => [...document.querySelectorAll('li .name')].map((name) => name.textContent))
			.toEqual(['Dusk', 'Ember']);
		await expect
			.poll(() => document.activeElement)
			.toBe(rowNamed('Ember').getByRole('button').first().element());
		expect(await library.storedBuild(frostKey)).toBeUndefined();

		await bin('Ember').click();
		await page.getByRole('button', { name: 'Remove', exact: true }).click();

		await expect.element(page.getByText('1 build · the last opened first')).toBeVisible();
		await expect
			.poll(() => document.activeElement)
			.toBe(rowNamed('Dusk').getByRole('button').first().element());
		expect(await library.storedBuild(emberKey)).toBeUndefined();
		expect(openBuilds.all).toEqual([]);
	});

	it('gives the first visit back once the last build is removed, the keyboard on its drop zone', async () => {
		await bin('Ember').click();
		await page.getByRole('button', { name: 'Remove', exact: true }).click();

		await expect.element(page.getByRole('button', { name: 'Open a sample build' })).toBeVisible();
		await expect
			.poll(() => document.activeElement)
			.toBe(page.getByRole('button', { name: /Add your first build/ }).element());
		await expect.element(page.getByRole('banner')).not.toBeInTheDocument();
		expect(await library.storedBuilds()).toEqual([]);
	});
});

describe('the keyboard on the library', () => {
	it('goes to the strip once the notice of the files refused is closed', async () => {
		await opening.open([NOT_TEXT_FILE]);

		await page.getByRole('alert').getByRole('button', { name: 'Close' }).click();

		await expect.poll(() => document.activeElement).toBe(strip().element());
	});

	it('goes to the strip once a tab is closed, no build shown', async () => {
		await opening.open([new File(['{ "name": "Frost" }'], 'frost.build')]);
		openBuilds.showNone();
		flushSync();

		await page.getByRole('button', { name: 'Close Frost' }).click();

		await expect.poll(() => document.activeElement).toBe(strip().element());
		expect(openBuilds.all.length).toBe(1);
	});

	it('goes to the strip once the last tab is closed, the band of the open builds gone', async () => {
		openBuilds.show(openBuilds.all[0]?.contentKey ?? '');
		flushSync();

		await page.getByRole('button', { name: 'Close Ember' }).click();

		await expect.element(page.getByRole('heading', { name: 'My library', level: 1 })).toBeVisible();
		await expect.poll(() => document.activeElement).toBe(strip().element());
		await expect
			.element(page.getByRole('navigation', { name: 'Open builds' }))
			.not.toBeInTheDocument();
	});

	it('goes to the strip once the notice is closed, no build open', async () => {
		openBuilds.close(openBuilds.all[0]?.contentKey ?? '');
		await opening.open([NOT_TEXT_FILE]);

		await page.getByRole('alert').getByRole('button', { name: 'Close' }).click();

		await expect.poll(() => document.activeElement).toBe(strip().element());
	});

	it('goes to the field when the strip is the field of Paste JSON', async () => {
		await opening.open([NOT_TEXT_FILE]);
		await page.getByRole('button', { name: 'Paste JSON' }).click();

		await page.getByRole('alert').getByRole('button', { name: 'Close' }).click();

		await expect.poll(() => document.activeElement).toBe(page.getByRole('textbox').element());
	});
});

describe('Paste JSON in the library', () => {
	it('turns the strip into a field 200 pixels high, against Drop a file instead, which gives it back, the keyboard on it', async () => {
		await page.getByRole('button', { name: 'Paste JSON' }).click();

		const fieldBox = page.getByRole('textbox', { name: 'The JSON of a build' }).element();
		const backBox = page
			.getByRole('button', { name: 'Drop a file instead' })
			.element()
			.getBoundingClientRect();
		expect([
			fieldBox.getBoundingClientRect().right,
			fieldBox.getBoundingClientRect().height,
			backBox.height
		]).toEqual([backBox.left, 200, 200]);
		expect(document.activeElement).toBe(fieldBox);

		await page.getByRole('button', { name: 'Drop a file instead' }).click();

		await expect.element(page.getByRole('textbox')).not.toBeInTheDocument();
		await expect.element(strip()).toBeVisible();
		expect(document.activeElement).toBe(page.getByRole('button', { name: 'Paste JSON' }).element());
	});

	it('gives the strip back on Esc', async () => {
		await page.getByRole('button', { name: 'Paste JSON' }).click();

		await userEvent.keyboard('{Escape}');

		await expect.element(page.getByRole('textbox')).not.toBeInTheDocument();
		await expect.element(strip()).toBeVisible();
	});

	it('gives the strip back to files dropped, the notice saying those refused', async () => {
		await page.getByRole('button', { name: 'Paste JSON' }).click();

		const event = new DragEvent('drop', {
			dataTransfer: filesTransfer([NOT_TEXT_FILE]),
			cancelable: true
		});
		window.dispatchEvent(event);
		fileDrop.drop(event);
		await opening.open([]);

		await expect.element(strip()).toBeVisible();
		await expect.element(page.getByRole('textbox')).not.toBeInTheDocument();
		await expect
			.element(page.getByRole('alert'))
			.toHaveTextContent("passive-tree.png isn't a text file");
	});

	it('opens a build pasted and shows it', async () => {
		await page.getByRole('button', { name: 'Paste JSON' }).click();

		page.getByRole('textbox').element().dispatchEvent(pasteEvent('{ "name": "Pasted" }'));
		await opening.open([]);

		await expect.element(page.getByRole('heading', { name: 'Pasted' })).toBeVisible();
		await expect.element(page.getByRole('heading', { name: 'My library' })).not.toBeInTheDocument();
	});
});

describe('the way to the library', () => {
	/** The band of the site. */
	const band = () => page.getByRole('banner');

	beforeEach(() => {
		const [ember] = openBuilds.all;
		if (ember === undefined) {
			throw new Error('no build open');
		}
		openBuilds.show(ember.contentKey);
		flushSync();
	});

	it('gives My library just after the brand, not the current page while a build is shown', async () => {
		const links = [...band().element().querySelectorAll('a, button')].map((link) =>
			link.textContent.trim()
		);
		expect(links.slice(0, 2)).toEqual(['Pathweaver', 'My library']);
		await expect
			.element(band().getByRole('link', { name: 'My library' }))
			.not.toHaveAttribute('aria-current');
	});

	it.each(['My library', 'Pathweaver'])(
		'shows the library from the page of a build by %s, My library then the current page',
		async (name) => {
			const link = band().getByRole('link', { name, exact: true });

			await followInPlace(link);

			await expect.element(link).toHaveAttribute('href', '/');
			await expect
				.element(page.getByRole('heading', { name: 'My library', level: 1 }))
				.toBeVisible();
			await expect
				.element(band().getByRole('link', { name: 'My library' }))
				.toHaveAttribute('aria-current', 'page');
			expect(openBuilds.all.length).toBe(1);
		}
	);

	it.each(['Control', 'Shift'])(
		'keeps the build shown when My library is opened elsewhere, %s held',
		async (key) => {
			const shown = openBuilds.current;

			await followInPlace(band().getByRole('link', { name: 'My library' }), {
				modifiers: [key as 'Control' | 'Shift']
			});

			expect(openBuilds.current).toBe(shown);
		}
	);
});
