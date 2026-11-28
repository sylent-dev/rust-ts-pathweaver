// The header of a build in a real browser, with the game data of the page.

import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { commands } from 'vitest/browser';
import type { OpenedBuild } from '#lib/core.ts';
import { shownTab } from '#lib/page/build-tab.svelte.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { openedBuild } from '#lib/page/opened-build.test-helper.ts';
import BuildHeader from './BuildHeader.svelte';
import BuildTabPanel from './BuildTabPanel.svelte';

let shown: ReturnType<typeof mount>[] = [];
let pageOfTheTest: HTMLElement | undefined;

afterEach(async () => {
	await commands.setMotion('no-preference');
	for (const component of shown) {
		void unmount(component);
	}
	shown = [];
	pageOfTheTest?.remove();
	pageOfTheTest = undefined;
	shownTab.show('overview');
});

/** The header of a build, once the game data have named its ascendancy. */
async function header(build: Partial<OpenedBuild>): Promise<HTMLElement> {
	await pageGameData.load();
	shown.push(
		mount(BuildHeader, {
			target: document.body,
			props: { build: { ...openedBuild('key'), name: 'Spark Stormweaver', ...build } }
		})
	);
	flushSync();
	const element = document.querySelector('header');
	if (element === null) {
		throw new Error('no header');
	}
	return element;
}

/** The line under the name, its spaces as a reader sees them. */
function byLine(element: HTMLElement): string | undefined {
	return element.querySelector('p')?.textContent?.replaceAll(/\s+/g, ' ').trim();
}

describe('the header of a build', () => {
	it('names the build, its author, its ascendancy and its class, by its portrait', async () => {
		const element = await header({ author: 'Lolcohol', ascendancy: 'Sorceress1' });
		expect(element.querySelector('h1')?.textContent).toBe('Spark Stormweaver');
		expect(byLine(element)).toBe('by Lolcohol · Stormweaver Sorceress');
		expect(element.querySelector('img')?.getAttribute('src')).toMatch(/sorceress1-88/);
	});

	it('writes an ascendancy the game data know not as its id, without a portrait', async () => {
		const element = await header({ author: 'Lolcohol', ascendancy: 'Ranger2' });
		expect([byLine(element), element.querySelector('img')]).toEqual([
			'by Lolcohol · Ranger2',
			null
		]);
	});

	it('writes the author alone without the mark that would part it from the ascendancy', async () => {
		const element = await header({ author: 'Lolcohol' });
		expect(byLine(element)).toBe('by Lolcohol');
	});

	it("draws the name, the author and an ascendancy the game data don't know each in an isolate of their direction", async () => {
		const element = await header({ name: 'מכשף', author: 'אבי', ascendancy: 'Ranger2' });
		expect([...element.querySelectorAll('bdi')].map((bdi) => bdi.textContent)).toEqual([
			'מכשף',
			'אבי',
			'Ranger2'
		]);
	});

	it('calls a build whose name shows nothing untitled, in the weak grey', async () => {
		const element = await header({ name: undefined });
		expect(element.querySelector('h1 .untitled')?.textContent).toBe('Untitled build');
	});

	it('draws no « N warnings » for a build without a warning', async () => {
		const element = await header({});
		expect(element.querySelector('.warnings')).toBeNull();
	});

	it('counts the warnings of the core and the ids the game data know not, as the panel does', async () => {
		const element = await header({
			ascendancy: 'Ranger2',
			warnings: { ...openedBuild('key').warnings, crowdedLevels: [{ level: 2, changes: 1001 }] }
		});
		expect(element.querySelector('.warnings')?.textContent?.trim()).toBe('2 warnings');
	});

	/**
	 * The header and the panel of the tabs of a build of an unknown ascendancy whose long
	 * description makes its About tab scroll, in a page whose tabs are 300 pixels high.
	 */
	async function headerOverTabsOfAWarnedBuild(): Promise<HTMLElement> {
		await pageGameData.load();
		const longDescription = Array.from({ length: 200 }, () => 'A line of the guide.').join('\n');
		const build: OpenedBuild = {
			...openedBuild('key'),
			ascendancy: 'Ranger2',
			description: {
				pieces: [
					{
						kind: 'text',
						text: longDescription,
						style: {
							isBold: false,
							isItalic: false,
							isUnderlined: false,
							size: undefined,
							colour: undefined
						}
					}
				],
				isCut: false
			}
		};
		pageOfTheTest = document.createElement('div');
		pageOfTheTest.style.setProperty('--build-tab-height', '300px');
		document.body.append(pageOfTheTest);
		shown.push(mount(BuildHeader, { target: pageOfTheTest, props: { build } }));
		shown.push(mount(BuildTabPanel, { target: pageOfTheTest, props: { id: 'panel', build } }));
		flushSync();
		return pageOfTheTest;
	}

	it('shows the About tab from the Overview, scrolled to its warnings, which take the focus', async () => {
		await commands.setMotion('reduce');
		const pageWithTheTabs = await headerOverTabsOfAWarnedBuild();

		pageWithTheTabs.querySelector<HTMLButtonElement>('header .warnings')?.click();

		// The panel 24 pixels under the top of the tab, scrolled to 16 pixels over it.
		expect([
			shownTab.current,
			pageWithTheTabs.querySelector('.about-tab')?.scrollTop,
			document.activeElement?.id
		]).toEqual(['about', 8, 'warnings']);
	});

	it('scrolls the About tab shown back up to its warnings', async () => {
		await commands.setMotion('reduce');
		const pageWithTheTabs = await headerOverTabsOfAWarnedBuild();
		shownTab.show('about');
		flushSync();
		const aboutTab = pageWithTheTabs.querySelector('.about-tab');
		aboutTab?.scrollTo({ top: 2000, behavior: 'instant' });

		pageWithTheTabs.querySelector<HTMLButtonElement>('header .warnings')?.click();

		expect(aboutTab?.scrollTop).toBe(8);
	});

	it('writes the ascendancy alone without an author', async () => {
		const ascendancyAlone = await header({ ascendancy: 'Witch3b' });
		expect(byLine(ascendancyAlone)).toBe('Abyssal Lich Witch');
	});
});
