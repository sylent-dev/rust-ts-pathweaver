// The warnings panel of the About tab in a real browser: its lines, the names of strangers
// isolated from their direction, its place over the description or in a column of its own.

import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import AboutTab from '#lib/about/AboutTab.svelte';
import type { BuildWarnings, GemEntry, OpenedBuild } from '#lib/core.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { openedBuild } from '#lib/page/opened-build.test-helper.ts';

let shown: ReturnType<typeof mount> | undefined;
let windowOfTheTab: HTMLElement | undefined;

afterEach(() => {
	if (shown !== undefined) {
		void unmount(shown);
		shown = undefined;
	}
	windowOfTheTab?.remove();
	windowOfTheTab = undefined;
});

/**
 * The About tab of a build of these gem entries and warnings of the core, in a window of this
 * width (the container `window` of the page, whose width the layout reads), the game data of the
 * page loaded.
 */
async function aboutTabOf(
	gemEntries: GemEntry[],
	warningsOfTheCore: Partial<BuildWarnings>,
	windowWidthInPixels = 1280
): Promise<HTMLElement> {
	await pageGameData.load();
	const build: OpenedBuild = {
		...openedBuild('key'),
		description: undefined,
		gemEntries,
		warnings: { ...openedBuild('key').warnings, ...warningsOfTheCore }
	};
	windowOfTheTab = document.createElement('div');
	windowOfTheTab.style.cssText = `container: window / inline-size; width: ${windowWidthInPixels}px`;
	document.body.append(windowOfTheTab);
	shown = mount(AboutTab, { target: windowOfTheTab, props: { build } });
	flushSync();
	return windowOfTheTab;
}

/** The text of an element, its spaces folded. */
function foldedText(element: Element | null | undefined): string | undefined {
	return element?.textContent?.replaceAll(/\s+/g, ' ').trim();
}

const BONESHATTER_ID = 'Metadata/Items/Gems/SkillGemBoneshatter';
const BRINK_OF_ANOTHER_FOLDER_ID = 'Metadata/Items/Gems/SupportGemBrink';

const UNKNOWN_BRINK_ON_BONESHATTER: GemEntry = {
	id: BRINK_OF_ANOTHER_FOLDER_ID,
	supportedSkillId: BONESHATTER_ID,
	ownLevels: { first: 1, last: 100 }
};

describe('the warnings panel', () => {
	it('is not drawn for a build without a warning', async () => {
		const tab = await aboutTabOf(
			[{ id: BONESHATTER_ID, supportedSkillId: undefined, ownLevels: { first: 1, last: 100 } }],
			{}
		);
		expect([tab.querySelector('.warnings-column'), tab.querySelector('.main')]).toEqual([
			null,
			expect.any(HTMLElement)
		]);
	});

	it('lists its warnings by part, each line with its mark, its name, what carries it, its levels and its reason', async () => {
		const tab = await aboutTabOf([UNKNOWN_BRINK_ON_BONESHATTER], {
			crowdedLevels: [{ level: 2, changes: 1200 }]
		});
		const panel = tab.querySelector('.warnings-column');

		expect([
			foldedText(panel?.querySelector('h3')),
			foldedText(panel?.querySelector('.intro')),
			[...(panel?.querySelectorAll('h4') ?? [])].map((part) => foldedText(part)),
			[...(panel?.querySelectorAll('.line') ?? [])].map((line) =>
				[...line.children].map((piece) => foldedText(piece))
			)
		]).toEqual([
			'2 warnings',
			"The ids without a reason aren't in the game data of 0.5.5: a file made for another version of the game is the usual cause. The rest of the build shows as usual.",
			['Gems · 1', 'Changes · 1'],
			[
				// The column of the reasons is drawn on every line, empty for an unknown id.
				['?', 'SupportGemBrink', 'on Boneshatter', '1–100', ''],
				['?', 'Level 2', '1,200 changes', 'over 1,000']
			]
		]);
		const [unknownLine, crowdedLine] = panel?.querySelectorAll('.line') ?? [];
		expect([
			unknownLine?.querySelector('.name')?.getAttribute('title'),
			unknownLine?.querySelector('.warning-mark')?.getAttribute('title'),
			crowdedLine?.querySelector('.warning-mark')?.getAttribute('title'),
			crowdedLine?.querySelector('.reason')?.getAttribute('title')
		]).toEqual([
			BRINK_OF_ANOTHER_FOLDER_ID,
			'Not in the game data of 0.5.5',
			'No player changes this much at one level: the file may be broken. The window of the level lists its first 200 changes.',
			'No player changes this much at one level: the file may be broken. The window of the level lists its first 200 changes.'
		]);
	});

	it('draws no column of reasons when every line is an unknown id', async () => {
		const tab = await aboutTabOf([UNKNOWN_BRINK_ON_BONESHATTER], {});
		expect(tab.querySelector('.warnings-column .reason')).toBeNull();
	});

	it('isolates each name written by a stranger from its direction, the words around it kept outside', async () => {
		const turningSkillId = 'Gem/\u{202e}SkillGemTurned';
		const tab = await aboutTabOf([], {
			supportsOutsideTheirSkill: [
				{
					id: 'Gem/\u{202e}SupportGemTurned',
					skill: turningSkillId,
					supportLevels: { first: 60, last: 80 },
					skillLevels: { first: 1, last: 40 }
				}
			]
		});
		const line = tab.querySelector('.warnings-column .line');

		expect([
			[...(line?.querySelectorAll('bdi') ?? [])].map((name) => name.textContent),
			line?.querySelector('.what-carries-it')?.lastChild?.textContent
		]).toEqual([['\u{202e}SupportGemTurned', '\u{202e}SkillGemTurned'], ' at 1–40']);
	});

	it('stands over the description at the width of a page of text', async () => {
		const tab = await aboutTabOf([UNKNOWN_BRINK_ON_BONESHATTER], {}, 1280);
		const warnings = tab.querySelector('.warnings-column')?.getBoundingClientRect();
		const main = tab.querySelector('.main')?.getBoundingClientRect();

		// 600 pixels of text, between its margins of 32.
		expect([warnings?.left, warnings?.width]).toEqual([main?.left, 664]);
		expect(warnings?.bottom).toBeLessThanOrEqual(main?.top ?? 0);
	});

	it('stands in a column of 460 pixels of its own between the colophon and the description in a wide window', async () => {
		const tab = await aboutTabOf([UNKNOWN_BRINK_ON_BONESHATTER], {}, 1700);
		const colophon = tab.querySelector('.colophon')?.getBoundingClientRect();
		const warnings = tab.querySelector('.warnings-column')?.getBoundingClientRect();
		const main = tab.querySelector('.main')?.getBoundingClientRect();

		expect([warnings?.left, warnings?.width, main?.left, main?.top]).toEqual([
			colophon?.right,
			460,
			warnings?.right,
			warnings?.top
		]);
	});
});
