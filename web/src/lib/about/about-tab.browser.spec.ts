// The About tab in a real browser, shown in the panel of the tabs.

import { flushSync } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import BuildTabPanel from '#lib/build/BuildTabPanel.svelte';
import type { ShownBuild } from '#lib/core.ts';
import { PLAIN_STYLE } from '#lib/markup/plain-text.test-helper.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { shownTab } from '#lib/page/build-tab.svelte.ts';
import { openedBuild } from '#lib/page/opened-build.test-helper.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import { popup } from '#lib/page/popup.svelte.ts';
import '#lib/style/base.css';
import '#lib/style/tokens.css';
import { tokenColour } from '#lib/style/token-colour.test-helper.ts';
import { heightsInRooms, tabRoom } from '#lib/build/tab-room.test-helper.ts';

afterEach(async () => {
	unmountEveryComponent();
	await resetPageState();
	vi.restoreAllMocks();
});

/** The panel of the tabs of a build, the About tab shown. */
function aboutTab(build: Partial<ShownBuild>): HTMLElement {
	shownTab.show('about');
	mountForTest(BuildTabPanel, {
		target: tabRoom(),
		props: { id: 'panel', build: { ...openedBuild('key'), ...build } }
	});
	flushSync();
	const panel = document.getElementById('panel');
	if (panel === null) {
		throw new Error('no panel');
	}
	return panel;
}

/** The facts of the colophon, each its title followed by the lines of its value. */
function facts(panel: HTMLElement): string[][] {
	return [...panel.querySelectorAll('.colophon dt')].map((title) => {
		const value = title.nextElementSibling;
		const entries = [...(value?.querySelectorAll('.entry') ?? [])].map(
			(entry) => entry.textContent
		);
		return [
			title.textContent,
			...(entries.length > 0 ? entries : [value?.textContent?.trim() ?? ''])
		];
	});
}

describe('the About tab', () => {
	it('shows the description of the author with its markup, over its watermark', () => {
		const panel = aboutTab({
			description: {
				pieces: [
					{
						kind: 'text',
						text: 'Guide',
						style: { ...PLAIN_STYLE, isBold: true }
					},
					{ kind: 'lineBreak' }
				],
				isCut: false
			}
		});
		expect([
			panel.querySelector('.description')?.textContent,
			panel.querySelector('.description .bold')?.textContent,
			panel.querySelector('.watermark svg')?.getAttribute('aria-hidden')
		]).toEqual(['Guide', 'Guide', 'true']);
	});

	it('says so when the author wrote no description', () => {
		const panel = aboutTab({ description: undefined });
		expect([
			panel.querySelector('.description-pane .none')?.textContent,
			panel.querySelector('.description')
		]).toEqual(['The author wrote no description.', null]);
	});

	it('names the build, its author and its ascendancy over its portrait, in its colophon', async () => {
		await pageGameData.load();
		const colophon = aboutTab({
			name: 'Spark',
			author: 'Lolcohol',
			ascendancy: 'Sorceress1'
		}).querySelector('.colophon');
		expect([
			colophon?.querySelector('h2')?.textContent,
			colophon?.querySelector('.by')?.textContent?.replaceAll(/\s+/g, ' ').trim(),
			colophon?.querySelector('h2 bdi')?.textContent
		]).toEqual(['Spark', 'by Lolcohol · Stormweaver Sorceress', 'Spark']);
		expect(colophon?.querySelector('img')?.getAttribute('src')).toMatch(/sorceress1-520/);
	});

	it('gives the levels of a build without a marker that is no snapshot, and its entries, each thing once', () => {
		const panel = aboutTab({
			levels: { lowest: 65, highest: 100, markers: [], changeCounts: [], isSnapshot: false },
			totals: { passives: 1, skills: 10, supports: 35, hints: 14 }
		});
		expect(facts(panel)).toEqual([
			['Levels', '65–100'],
			['Entries', '1 passive', '10 skills', '35 supports', '14 items'],
			['Guide', 'none']
		]);
	});

	it('ends its colophon with the file of the build', () => {
		const panel = aboutTab({ fileSizeInBytes: 630 });
		const colophon = panel.querySelector('.colophon');
		const file = colophon?.querySelector<HTMLButtonElement>('button.file');
		expect([
			colophon?.lastElementChild?.contains(file ?? null),
			file?.querySelector('.words')?.textContent?.replaceAll(/\s+/g, ' ').trim(),
			file?.title
		]).toEqual([true, 'Download .build 630 bytes', 'A build of the tests.build']);
	});

	it('downloads the file of its colophon and opens the box of where the game reads it', async () => {
		const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
		const panel = aboutTab({});
		panel.querySelector<HTMLButtonElement>('.colophon button.file')?.click();

		expect([click.mock.calls.length, popup.isOpen('download-box')]).toEqual([1, true]);
	});

	it('says under the description where the game reads the builds, the FAQ a link to its question', () => {
		const panel = aboutTab({});
		const where = panel.querySelector('.description-pane .where');
		expect([where?.textContent?.trim(), where?.querySelector('a')?.getAttribute('href')]).toEqual([
			'The game reads the builds of its Build Planner in a folder of its own: the FAQ says where.',
			'/faq#build-in-game'
		]);
	});

	it('says a build that is the same at every level is a snapshot', () => {
		const panel = aboutTab({
			levels: { lowest: 1, highest: 100, markers: [], changeCounts: [], isSnapshot: true }
		});
		expect(facts(panel)[0]).toEqual(['Levels', 'a snapshot']);
	});

	it('links its guide by its site, in a new tab that keeps no hold on the page', () => {
		const address = 'https://www.mobalytics.gg/poe-2/builds/comet';
		const guide = aboutTab({ guide: { kind: 'link', address } }).querySelector('.guide');
		const link = guide?.querySelector('a');
		expect([
			link?.textContent,
			link?.getAttribute('href'),
			link?.getAttribute('title'),
			link?.getAttribute('target'),
			link?.getAttribute('rel'),
			guide?.querySelector('.from')
		]).toEqual(['mobalytics.gg', address, address, '_blank', 'noopener noreferrer', null]);
	});

	it('keeps its guide on one line inside its pane, the end only of a long site', () => {
		const address = 'https://mobalytics.gg-guides-and-builds-for-poe2.evil.io/x';
		const panel = aboutTab({ guide: { kind: 'link', address } });
		const link = panel.querySelector('.guide a');
		const pane = panel.querySelector('.colophon')?.getBoundingClientRect();
		if (link === null || pane === undefined) {
			throw new Error('no guide');
		}
		const text = document.createRange();
		text.selectNodeContents(link);
		expect([link.textContent, text.getClientRects().length]).toEqual([
			'…and-builds-for-poe2.evil.io',
			1
		]);
		expect(text.getBoundingClientRect().right).toBeLessThanOrEqual(pane.right);
	});

	it('says a guide taken from the description comes from there', () => {
		const address = 'https://maxroll.gg/poe2/build-guides/ice-shot';
		const guide = aboutTab({ guide: { kind: 'fromDescription', address } }).querySelector('.guide');
		expect([
			guide?.querySelector('a')?.textContent,
			guide?.querySelector('a')?.getAttribute('title'),
			guide?.querySelector('.from')?.textContent
		]).toEqual(['maxroll.gg', address, 'from the description']);
	});

	it.each([
		[{ kind: 'text', text: 'my guide' }, 'my guide'],
		[{ kind: 'link', address: 'https://[' }, 'https://[']
	] as const)(
		"writes a guide that is no address, or whose site the browser can't read, as text: %o",
		(guide, text) => {
			const element = aboutTab({ guide }).querySelector('.guide');
			expect([element?.querySelector('a'), element?.querySelector('.text')?.textContent]).toEqual([
				null,
				text
			]);
		}
	);

	it('says none in the weak grey without a guide', () => {
		const guide = aboutTab({ guide: undefined }).querySelector('.guide');
		expect(guide?.querySelector('.none')?.textContent).toBe('none');
	});

	it('calls a build whose name shows nothing untitled, in the weak grey', () => {
		const panel = aboutTab({ name: undefined });
		expect(panel.querySelector('.colophon h2 .untitled')?.textContent).toBe('Untitled build');
	});

	it('takes the height of its room, never less than the least of a tab, scrolling inside, on the colour of the side column', () => {
		const panel = aboutTab({ description: undefined });
		const scroller = panel.querySelector<HTMLElement>('.about-tab');
		const room = panel.parentElement;
		if (scroller === null || room === null) {
			throw new Error('no .about-tab in its room');
		}
		expect([...heightsInRooms(room, scroller), getComputedStyle(scroller).backgroundColor]).toEqual(
			[640, 120, true, 2000, tokenColour('--side-column')]
		);
	});

	it('is shown only when its tab is', () => {
		const panel = aboutTab({ description: undefined });
		shownTab.show('skills');
		flushSync();
		expect(panel.querySelector('.about-tab')).toBeNull();
	});
});
