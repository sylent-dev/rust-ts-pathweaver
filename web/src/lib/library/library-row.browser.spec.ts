// A row of the library in a real browser, with the game data of the page.

import { flushSync } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '#lib/style/tokens.css';
import '#lib/style/base.css';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { openedBuild } from '#lib/page/opened-build.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import { type LibraryRow, libraryRowOf } from './library-rows.svelte.ts';
import LibraryRowComponent from './LibraryRow.svelte';

afterEach(async () => {
	for (const call of Object.values(calls)) {
		call.mockClear();
	}
	unmountEveryComponent();
	await resetPageState();
});

/** Now, in the tests: 8 December 2026, 18:30, by the clock of the browser. */
const NOW_MS = new Date(2026, 11, 8, 18, 30).getTime();

/** The row of a build named Spark Stormweaver, from level 1 to 100, opened at 18:02 today. */
function rowOf(changes: Partial<LibraryRow> = {}): LibraryRow {
	return {
		...libraryRowOf(
			{ ...openedBuild('key'), name: 'Spark Stormweaver' },
			new Date(2026, 11, 8, 18, 2).getTime()
		),
		...changes
	};
}

/** What the row is called back with, as the library page would. */
const calls = { onask: vi.fn(), oncancel: vi.fn(), onremove: vi.fn() };

/**
 * The row drawn in a list 880 pixels wide, once the game data have named its ascendancy: its build
 * not open, the row not asking, unless said.
 */
async function drawn(
	row: LibraryRow,
	{ isOpen = false, isAsking = false }: { isOpen?: boolean; isAsking?: boolean } = {}
): Promise<HTMLElement> {
	vi.spyOn(Date, 'now').mockReturnValue(NOW_MS);
	await pageGameData.load();
	const list = document.createElement('ol');
	list.style.setProperty('width', '880px');
	list.style.setProperty('padding', '0');
	document.body.append(list);
	mountForTest(LibraryRowComponent, {
		target: list,
		props: { row, isOpen, isAsking, ...calls }
	});
	flushSync();
	const item = list.querySelector('li');
	if (item === null) {
		throw new Error('no row');
	}
	return item;
}

/** The words of a part of the row, its spaces as a reader sees them. */
function wordsOf(row: HTMLElement, selector: string): string | undefined {
	return row.querySelector(selector)?.textContent?.replaceAll(/\s+/g, ' ').trim();
}

describe('a row of the library', () => {
	it('shows the portrait, the name over its author, ascendancy, class and levels, and when it was opened', async () => {
		const row = await drawn(
			rowOf({
				author: 'Lolcohol',
				ascendancy: 'Sorceress1',
				levels: { lowest: 4, highest: 60, isSnapshot: false }
			})
		);

		expect([
			wordsOf(row, '.name'),
			wordsOf(row, '.meta'),
			wordsOf(row, '.opened-at'),
			row.querySelector<HTMLElement>('.name')?.title,
			row.querySelector('img')?.getAttribute('src')
		]).toEqual([
			'Spark Stormweaver',
			'by Lolcohol · Stormweaver (Sorceress) · levels 4–60',
			'today, 18:02',
			'Spark Stormweaver',
			expect.stringMatching(/sorceress1-88/)
		]);
	});

	it('says « snapshot » for a build the same at every level, without « by » nor ascendancy when it has none', async () => {
		const row = await drawn(rowOf({ levels: { lowest: 1, highest: 100, isSnapshot: true } }));

		expect(wordsOf(row, '.meta')).toBe('snapshot');
	});

	it('parts the author or the ascendancy alone from the levels', async () => {
		const byAuthor = await drawn(rowOf({ author: 'Lolcohol' }));
		expect(wordsOf(byAuthor, '.meta')).toBe('by Lolcohol · levels 1–100');
		unmountEveryComponent();

		const ofAscendancy = await drawn(rowOf({ ascendancy: 'Sorceress1' }));
		expect(wordsOf(ofAscendancy, '.meta')).toBe('Stormweaver (Sorceress) · levels 1–100');
	});

	it('writes an ascendancy the game data don’t know as its id, in an isolate', async () => {
		const row = await drawn(rowOf({ author: 'אבי', ascendancy: 'Ranger2' }));

		expect(wordsOf(row, '.meta')).toBe('by אבי · Ranger2 · levels 1–100');
		expect([...row.querySelectorAll('.meta bdi')].map((isolate) => isolate.textContent)).toEqual([
			'אבי',
			'Ranger2'
		]);
	});

	it('names a build that shows no name « Untitled build », in its title too', async () => {
		const row = await drawn(rowOf({ name: undefined }));

		expect([wordsOf(row, '.name'), row.querySelector<HTMLElement>('.name')?.title]).toEqual([
			'Untitled build',
			'Untitled build'
		]);
	});

	it('is 56 pixels high, its portrait a square the full height, its name cut to fit', async () => {
		const longName =
			'A name far longer than the row of the library can ever hold on one line '.repeat(3);
		const row = await drawn(rowOf({ name: longName, ascendancy: 'Sorceress1' }));
		const portrait = row.querySelector('img')?.getBoundingClientRect();
		const name = row.querySelector<HTMLElement>('.name');

		expect([row.getBoundingClientRect().height, portrait?.width, portrait?.height]).toEqual([
			56, 56, 56
		]);
		expect((name?.scrollWidth ?? 0) > (name?.clientWidth ?? 0)).toBe(true);
	});

	it('ends with its bin, named for a screen reader and on its hover, which makes it ask', async () => {
		const row = await drawn(rowOf());
		const bin = row.querySelector<HTMLButtonElement>('button:last-child');

		expect([bin?.getAttribute('aria-label'), bin?.title]).toEqual([
			'Remove from the library',
			'Remove from the library'
		]);
		bin?.click();
		expect([calls.onask.mock.calls.length, calls.onremove.mock.calls.length]).toEqual([1, 0]);
	});
});

describe('a row that asks', () => {
	it('cuts a long name to fit, never the words around it, 56 pixels high', async () => {
		const longName =
			'A name far longer than the row of the library can ever hold on one line '.repeat(3);
		const row = await drawn(rowOf({ name: longName, ascendancy: 'Sorceress1' }), {
			isOpen: true,
			isAsking: true
		});
		const name = row.querySelector<HTMLElement>('.question-name');
		const words = [...row.querySelectorAll<HTMLElement>('.question > span')];

		expect(words.map((part) => part.textContent)).toEqual([
			'Remove “',
			'” from the library for good?',
			'Its tab closes too.'
		]);
		expect((name?.scrollWidth ?? 0) > (name?.clientWidth ?? 0)).toBe(true);
		expect(words.map((part) => part.scrollWidth <= part.clientWidth)).toEqual([true, true, true]);
		expect(row.getBoundingClientRect().height).toBe(56);
	});

	it('describes Remove and Cancel by its question to a screen reader', async () => {
		const row = await drawn(rowOf(), { isOpen: true, isAsking: true });
		const [remove, cancel] = row.querySelectorAll('button');

		await expect
			.element(remove)
			.toHaveAccessibleDescription(
				'Remove “Spark Stormweaver” from the library for good? Its tab closes too.'
			);
		await expect
			.element(cancel)
			.toHaveAccessibleDescription(
				'Remove “Spark Stormweaver” from the library for good? Its tab closes too.'
			);
	});

	it('calls Remove and Cancel back, and Esc as Cancel', async () => {
		const row = await drawn(rowOf(), { isAsking: true });
		const [remove, cancel] = row.querySelectorAll('button');

		remove?.click();
		cancel?.click();
		cancel?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

		expect([calls.onremove.mock.calls.length, calls.oncancel.mock.calls.length]).toEqual([1, 2]);
	});
});
