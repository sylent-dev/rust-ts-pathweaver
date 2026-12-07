// The warnings panel of the About tab in a real browser: its lines, the names of strangers
// isolated from their direction, its place over the description or in a column of its own.

import { flushSync } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import AboutTab from '#lib/about/AboutTab.svelte';
import { type GemEntry, KeptBuild, type ReadBuild, readBuildFile } from '#lib/core.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import {
	BONESHATTER_ID,
	BRINK_OF_ANOTHER_FOLDER_ID,
	buildWithWarnings,
	skillGemEntry,
	supportGemEntry
} from './warned-build.test-helper.ts';
import '#lib/style/tokens.css';

/** The window a test adds to the page, removed after it. */
let windowToRemove: HTMLElement | undefined;

afterEach(() => {
	unmountEveryComponent();
	windowToRemove?.remove();
	windowToRemove = undefined;
});

/**
 * The window of the page holding the About tab of this build, of this width (the container
 * `window` of the page, whose width the layout reads), the game data of the page loaded.
 */
async function windowWithAboutTabOf(
	build: ReadBuild,
	windowWidthInPixels = 1280
): Promise<HTMLElement> {
	await pageGameData.load();
	const windowOfTheTab = document.createElement('div');
	windowToRemove = windowOfTheTab;
	windowOfTheTab.style.cssText = `container: window / inline-size; width: ${windowWidthInPixels}px`;
	document.body.append(windowOfTheTab);
	mountForTest(AboutTab, { target: windowOfTheTab, props: { build } });
	flushSync();
	return windowOfTheTab;
}

/** The space over the description of the About tab in this window. */
function descriptionPaddingTop(windowOfTheTab: HTMLElement): string | undefined {
	const descriptionPane = windowOfTheTab.querySelector('.description-pane');
	return descriptionPane === null ? undefined : getComputedStyle(descriptionPane).paddingTop;
}

/** The text of an element, its spaces folded. */
function foldedText(element: Element | null | undefined): string | undefined {
	return element?.textContent?.replaceAll(/\s+/g, ' ').trim();
}

const UNKNOWN_BRINK_ON_BONESHATTER: GemEntry = supportGemEntry(
	BRINK_OF_ANOTHER_FOLDER_ID,
	BONESHATTER_ID
);

describe('the warnings panel', () => {
	it('is not drawn for a build without a warning', async () => {
		const windowOfTheTab = await windowWithAboutTabOf(
			buildWithWarnings([skillGemEntry(BONESHATTER_ID)])
		);
		expect([
			windowOfTheTab.querySelector('.warnings-frame'),
			windowOfTheTab.querySelector('.description-pane')
		]).toEqual([null, expect.any(HTMLElement)]);
	});

	it('lists its warnings by part, each line with its mark, its name, what carries it or what it is, its levels or a count, and its reason', async () => {
		const windowOfTheTab = await windowWithAboutTabOf({
			...buildWithWarnings([UNKNOWN_BRINK_ON_BONESHATTER], {
				invalidIntervals: [
					{
						entry: { kind: 'passive', id: 'dexterity46' },
						interval: { kind: 'level', level: 130 }
					}
				],
				crowdedLevels: [{ level: 2, changeCount: 1200 }],
				ignoredEntries: [
					{
						idStart: 'SkillGemAAAA',
						idLengthInBytes: 512_000,
						entryKind: { kind: 'skill', supportCount: 600 }
					}
				]
			}),
			ascendancy: 'Ranger2'
		});
		const panel = windowOfTheTab.querySelector('.warnings-frame');

		expect([
			foldedText(panel?.querySelector('h3')),
			foldedText(panel?.querySelector('.intro')),
			[...(panel?.querySelectorAll('h4') ?? [])].map((part) => foldedText(part)),
			[...(panel?.querySelectorAll('.line') ?? [])].map((line) =>
				[...line.children].map((piece) => foldedText(piece))
			)
		]).toEqual([
			'5 warnings',
			"The ids without a reason aren't in the game data of 0.5.5: a file made for another version of the game is the usual cause. The rest of the build shows as usual.",
			// Every part, each title of the translation file drawn once.
			['Ascendancy · 1', 'Gems · 1', 'Levels · 1', 'Changes · 1', 'Ignored · 1'],
			[
				// The column of the reasons is drawn on every line, empty for an unknown id.
				['?', 'Ranger2', ''],
				['?', 'SupportGemBrink', 'on Boneshatter', '1–100', ''],
				['?', 'dexterity46', '130', 'unreadable'],
				['?', 'Level 2', '1,200 changes', 'over 1,000'],
				// The start of an id ignored, never its whole id.
				['?', 'SkillGemAAAA…', 'a skill, 600 supports', '500 KB', 'id too long']
			]
		]);
		const [, unknownLine, , crowdedLine] = panel?.querySelectorAll('.line') ?? [];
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

	it('lists the passives the tree of the build does not draw, read along it: an unknown id, one of another ascendancy named as the game names it', async () => {
		const deadeye = {
			name: 'A Deadeye',
			ascendancy: 'Ranger1',
			passives: [
				{ id: 'not_a_real_passive_123', level_interval: [41, 100] },
				'AscendancyRanger3Notable2'
			]
		};
		const kept = readBuildFile(new TextEncoder().encode(JSON.stringify(deadeye)));
		if (!(kept instanceof KeptBuild)) {
			throw new Error('refused');
		}
		const windowOfTheTab = await windowWithAboutTabOf({ ...kept.shown, kept });
		const panel = windowOfTheTab.querySelector('.warnings-frame');
		const lines = [...(panel?.querySelectorAll('.line') ?? [])];

		expect([
			foldedText(panel?.querySelector('.intro')),
			[...(panel?.querySelectorAll('h4') ?? [])].map((part) => foldedText(part)),
			lines.map((line) => [...line.children].map((piece) => foldedText(piece))),
			lines.map((line) => line.querySelector('.warning-mark')?.getAttribute('title'))
		]).toEqual([
			// The unknown id read from the reason the core gives, the other line with its own.
			"The ids without a reason aren't in the game data of 0.5.5: a file made for another version of the game is the usual cause. The rest of the build shows as usual.",
			['Passives · 2'],
			[
				['?', 'not_a_real_passive_123', '41–100', ''],
				['?', 'Relentless Pursuit', 'of the Pathfinder', '1–100', 'other ascendancy']
			],
			[
				'Not in the game data of 0.5.5',
				"Not offered to the ascendancy of the build: the tree doesn't draw it, nor count it in the points spent. The window of « N changes » still lists it."
			]
		]);
		unmountEveryComponent();
		kept.free();
	});

	it('draws no column of reasons when every line is an unknown id', async () => {
		const windowOfTheTab = await windowWithAboutTabOf(
			buildWithWarnings([UNKNOWN_BRINK_ON_BONESHATTER])
		);
		expect(windowOfTheTab.querySelector('.warnings-frame .reason')).toBeNull();
	});

	it('isolates each name written by a stranger from its direction, the words around it kept outside', async () => {
		const turningSkillId = 'Gem/\u{202e}SkillGemTurned';
		const windowOfTheTab = await windowWithAboutTabOf(
			buildWithWarnings([], {
				supportsOutsideTheirSkill: [
					{
						id: 'Gem/\u{202e}SupportGemTurned',
						skill: turningSkillId,
						supportLevels: { first: 60, last: 80 },
						skillLevels: { first: 1, last: 40 }
					}
				]
			})
		);
		const line = windowOfTheTab.querySelector('.warnings-frame .line');

		expect([
			[...(line?.querySelectorAll('bdi') ?? [])].map((name) => name.textContent),
			line?.querySelector('.what-carries-it')?.textContent
		]).toEqual([
			['\u{202e}SupportGemTurned', '\u{202e}SkillGemTurned'],
			// The isolate holds the name alone: « on » and « at 1–40 » stay outside it.
			'on \u{202e}SkillGemTurned at 1–40'
		]);
	});

	it('stands over the description at the width of a page of text', async () => {
		const windowOfTheTab = await windowWithAboutTabOf(
			buildWithWarnings([UNKNOWN_BRINK_ON_BONESHATTER]),
			1280
		);
		const warningsBox = windowOfTheTab.querySelector('.warnings-frame')?.getBoundingClientRect();
		const descriptionBox = windowOfTheTab
			.querySelector('.description-pane')
			?.getBoundingClientRect();

		// 600 pixels of text, between its margins of 32; the description 26 pixels under it.
		expect([warningsBox?.left, warningsBox?.width]).toEqual([descriptionBox?.left, 664]);
		expect(warningsBox?.bottom).toBeLessThanOrEqual(descriptionBox?.top ?? 0);
		expect(descriptionPaddingTop(windowOfTheTab)).toBe('26px');
	});

	it('stands in a column of 460 pixels of its own between the colophon and the description in a wide window', async () => {
		const windowOfTheTab = await windowWithAboutTabOf(
			buildWithWarnings([UNKNOWN_BRINK_ON_BONESHATTER]),
			1700
		);
		const colophonBox = windowOfTheTab.querySelector('.colophon')?.getBoundingClientRect();
		const warningsBox = windowOfTheTab.querySelector('.warnings-frame')?.getBoundingClientRect();
		const descriptionBox = windowOfTheTab
			.querySelector('.description-pane')
			?.getBoundingClientRect();

		expect([
			warningsBox?.left,
			warningsBox?.width,
			descriptionBox?.left,
			descriptionBox?.top
		]).toEqual([colophonBox?.right, 460, warningsBox?.right, warningsBox?.top]);
		// At the top of the tab, as the warnings beside it.
		expect(descriptionPaddingTop(windowOfTheTab)).toBe('24px');
	});
});
