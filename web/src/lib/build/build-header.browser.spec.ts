// The header of a build in a real browser, with the game data of the page.

import { flushSync } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { commands } from 'vitest/browser';
import type { ShownBuild, ReadBuild } from '#lib/core.ts';
import { shownTab } from '#lib/page/build-tab.svelte.ts';
import { plainText } from '#lib/markup/plain-text.test-helper.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { openedBuild } from '#lib/page/opened-build.test-helper.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import '#lib/style/tokens.css';
import '#lib/style/base.css';
import BuildHeader from './BuildHeader.svelte';
import BuildTabPanel from './BuildTabPanel.svelte';

/** The elements a test adds to the page, removed after it. */
let elementsAddedToThePage: HTMLElement[] = [];

afterEach(async () => {
	unmountEveryComponent();
	for (const element of elementsAddedToThePage) {
		element.remove();
	}
	elementsAddedToThePage = [];
	await resetPageState();
});

/** The header of a build, once the game data have named its ascendancy. */
async function header(build: Partial<ShownBuild>): Promise<HTMLElement> {
	await pageGameData.load();
	mountForTest(BuildHeader, {
		target: document.body,
		props: { build: { ...openedBuild('key'), name: 'Spark Stormweaver', ...build } }
	});
	flushSync();
	const headerElement = document.querySelector('header');
	if (headerElement === null) {
		throw new Error('no header');
	}
	return headerElement;
}

/** The line under the name, its spaces as a reader sees them. */
function byLine(headerElement: HTMLElement): string | undefined {
	return headerElement.querySelector('p')?.textContent?.replaceAll(/\s+/g, ' ').trim();
}

describe('the header of a build', () => {
	it('names the build, its author, its ascendancy and its class, by its portrait', async () => {
		const headerElement = await header({ author: 'Lolcohol', ascendancy: 'Sorceress1' });
		expect(headerElement.querySelector('h1')?.textContent).toBe('Spark Stormweaver');
		expect(byLine(headerElement)).toBe('by Lolcohol · Stormweaver Sorceress');
		expect(headerElement.querySelector('img')?.getAttribute('src')).toMatch(/sorceress1-88/);
	});

	it('writes an ascendancy the game data know not as its id, without a portrait', async () => {
		const headerElement = await header({ author: 'Lolcohol', ascendancy: 'Ranger2' });
		expect([byLine(headerElement), headerElement.querySelector('img')]).toEqual([
			'by Lolcohol · Ranger2',
			null
		]);
	});

	it('keeps its square empty for a build without an ascendancy', async () => {
		const headerElement = await header({ author: 'Lolcohol' });
		const square = headerElement.firstElementChild;
		const box = square?.getBoundingClientRect();
		expect([square?.tagName, box?.width, box?.height]).toEqual(['SPAN', 66, 66]);
	});

	it('names no ascendancy and draws no portrait while the game data load', async () => {
		vi.spyOn(pageGameData, 'state', 'get').mockReturnValue({ kind: 'loading' });
		mountForTest(BuildHeader, {
			target: document.body,
			props: { build: { ...openedBuild('key'), author: 'Lolcohol', ascendancy: 'Sorceress1' } }
		});
		flushSync();
		const headerElement = document.querySelector('header');

		expect([
			headerElement && byLine(headerElement),
			headerElement?.querySelector('img'),
			headerElement?.firstElementChild?.tagName
		]).toEqual(['by Lolcohol', null, 'SPAN']);
	});

	it('writes the author alone without the mark that would part it from the ascendancy', async () => {
		const headerElement = await header({ author: 'Lolcohol' });
		expect(byLine(headerElement)).toBe('by Lolcohol');
	});

	it("draws the name, the author and an ascendancy the game data don't know each in an isolate of their direction", async () => {
		const headerElement = await header({ name: 'מכשף', author: 'אבי', ascendancy: 'Ranger2' });
		expect([...headerElement.querySelectorAll('bdi')].map((bdi) => bdi.textContent)).toEqual([
			'מכשף',
			'אבי',
			'Ranger2'
		]);
	});

	it('calls a build whose name shows nothing untitled, in the weak grey', async () => {
		const headerElement = await header({ name: undefined });
		expect(headerElement.querySelector('h1 .untitled')?.textContent).toBe('Untitled build');
	});

	it('draws no « N warnings » for a build without a warning', async () => {
		const headerElement = await header({});
		expect(headerElement.querySelector('.warning-count')).toBeNull();
	});

	it('counts the warnings of the core and the ids the game data know not', async () => {
		const headerElement = await header({
			ascendancy: 'Ranger2',
			warnings: { ...openedBuild('key').warnings, crowdedLevels: [{ level: 2, changeCount: 1001 }] }
		});
		expect(headerElement.querySelector('.warning-count')?.textContent?.trim()).toBe('2 warnings');
	});

	it('ends with the file of the build, 28 pixels after « N warnings »', async () => {
		const headerElement = await header({
			warnings: {
				...openedBuild('key').warnings,
				crowdedLevels: [{ level: 2, changeCount: 1001 }]
			},
			fileSizeInBytes: 45_000
		});
		const file = headerElement.querySelector<HTMLButtonElement>('button.file');
		const warningCount = headerElement.querySelector('.warning-count');
		expect([
			headerElement.lastElementChild,
			file?.querySelector('.words')?.textContent?.replaceAll(/\s+/g, ' ').trim(),
			file?.title,
			(file?.getBoundingClientRect().left ?? 0) - (warningCount?.getBoundingClientRect().right ?? 0)
		]).toEqual([file, 'Download .build 44 KB', 'A build of the tests.build', 28]);
	});

	/**
	 * The header and the panel of the tabs of a build of an unknown ascendancy, an unknown unique
	 * and a slot the game doesn't have, whose long description makes its About tab scroll, in a
	 * page whose tabs are 300 pixels high and that is higher than the window, as the page is in a
	 * low window.
	 */
	async function headerOverTabsOfAWarnedBuild(): Promise<HTMLElement> {
		await pageGameData.load();
		const longDescription = Array.from({ length: 200 }, () => 'A line of the guide.').join('\n');
		const build: ReadBuild = {
			...openedBuild('key'),
			ascendancy: 'Ranger2',
			hintEntries: [
				{
					hint: { slot: 'Ring1', item: { kind: 'unique', name: 'Ring of the Old Ones' } },
					isSlotKnown: true,
					ownLevels: { first: 1, last: 100 }
				},
				{
					hint: { slot: 'Ring3', item: { kind: 'unnamed' } },
					isSlotKnown: false,
					ownLevels: { first: 1, last: 100 }
				}
			],
			description: plainText(longDescription)
		};
		const pageWithTheTabs = document.createElement('div');
		elementsAddedToThePage.push(pageWithTheTabs);
		pageWithTheTabs.style.setProperty('--build-tab-height', '300px');
		document.body.append(pageWithTheTabs);
		mountForTest(BuildHeader, { target: pageWithTheTabs, props: { build } });
		mountForTest(BuildTabPanel, { target: pageWithTheTabs, props: { id: 'panel', build } });
		const restOfAHighPage = document.createElement('div');
		restOfAHighPage.style.height = '3000px';
		pageWithTheTabs.append(restOfAHighPage);
		flushSync();
		return pageWithTheTabs;
	}

	it('shows the About tab from the Overview, scrolled to its warnings, which take the focus', async () => {
		await commands.setMotion('reduce');
		const pageWithTheTabs = await headerOverTabsOfAWarnedBuild();

		pageWithTheTabs.querySelector<HTMLButtonElement>('header .warning-count')?.click();

		// The panel 24 pixels under the top of the tab, scrolled to 16 pixels over it; the tab
		// alone, the page left where it was.
		expect([
			shownTab.current,
			pageWithTheTabs.querySelector('.about-tab')?.scrollTop,
			document.scrollingElement?.scrollTop,
			document.activeElement?.id
		]).toEqual(['about', 8, 0, 'warnings']);
		// The same count as the title of the panel: both read the same lines, the ascendancy, the
		// unique and the slot.
		const headerCount = pageWithTheTabs.querySelector('header .warning-count')?.textContent;
		expect(headerCount?.trim()).toBe('3 warnings');
		expect(headerCount?.trim()).toBe(
			pageWithTheTabs.querySelector('.about-tab h3')?.textContent?.trim()
		);
	});

	it('scrolls the About tab already shown back up to its warnings', async () => {
		await commands.setMotion('reduce');
		const pageWithTheTabs = await headerOverTabsOfAWarnedBuild();
		shownTab.show('about');
		flushSync();
		const aboutTab = pageWithTheTabs.querySelector('.about-tab');
		aboutTab?.scrollTo({ top: 2000, behavior: 'instant' });

		pageWithTheTabs.querySelector<HTMLButtonElement>('header .warning-count')?.click();

		expect(aboutTab?.scrollTop).toBe(8);
	});

	it('scrolls to the warnings smoothly when the system asks for no less motion', async () => {
		const pageWithTheTabs = await headerOverTabsOfAWarnedBuild();

		pageWithTheTabs.querySelector<HTMLButtonElement>('header .warning-count')?.click();

		const aboutTab = pageWithTheTabs.querySelector('.about-tab');
		expect(aboutTab?.scrollTop).toBe(0);
		await vi.waitFor(() => {
			expect(aboutTab?.scrollTop).toBe(8);
		});
		expect(document.scrollingElement?.scrollTop).toBe(0);
	});

	it('writes the ascendancy alone without an author', async () => {
		const ascendancyAlone = await header({ ascendancy: 'Witch3b' });
		expect(byLine(ascendancyAlone)).toBe('Abyssal Lich Witch');
	});
});
