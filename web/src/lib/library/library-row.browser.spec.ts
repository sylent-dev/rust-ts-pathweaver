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

/** The row drawn, once the game data have named its ascendancy. */
async function drawn(row: LibraryRow): Promise<HTMLElement> {
	vi.spyOn(Date, 'now').mockReturnValue(NOW_MS);
	await pageGameData.load();
	const list = document.createElement('ol');
	document.body.append(list);
	mountForTest(LibraryRowComponent, { target: list, props: { row } });
	flushSync();
	const button = list.querySelector('button');
	if (button === null) {
		throw new Error('no row');
	}
	return button;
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
		row.parentElement?.style.setProperty('width', '880px');
		const portrait = row.querySelector('img')?.getBoundingClientRect();
		const name = row.querySelector<HTMLElement>('.name');

		expect([row.getBoundingClientRect().height, portrait?.width, portrait?.height]).toEqual([
			56, 56, 56
		]);
		expect((name?.scrollWidth ?? 0) > (name?.clientWidth ?? 0)).toBe(true);
	});
});
