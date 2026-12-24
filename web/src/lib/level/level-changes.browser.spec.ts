// The window of « N changes » in a real browser: opened from the level band, its lines read from
// the build kept in the core, replaced as the level moves under it.

import { flushSync } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import type { LevelChange, ReadBuild } from '#lib/core.ts';
import { shownTab } from '#lib/page/build-tab.svelte.ts';
import { chosenHint } from '#lib/page/chosen-hint.svelte.ts';
import { openBuilds } from '#lib/page/open-builds.svelte.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { hearClick, hearKey } from '#lib/page/page-events.ts';
import { plainText } from '#lib/markup/plain-text.test-helper.ts';
import { keptInTests, openedBuild } from '#lib/page/opened-build.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import { popup } from '#lib/page/popup.svelte.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import '#lib/style/tokens.css';
import '#lib/style/base.css';
import { tokenColour } from '#lib/style/token-colour.test-helper.ts';
import { gemMarkIn } from '#lib/skills/gem-mark.test-helper.ts';
import ChangeName from './ChangeName.svelte';
import ChangeSign from './ChangeSign.svelte';
import LevelBand from './LevelBand.svelte';

afterEach(async () => {
	await userEvent.unhover(document.body);
	unmountEveryComponent();
	await resetPageState();
	document.removeEventListener('click', hearClick);
});

/**
 * What changes at 30 and at 60, the markers of the build; nothing at 45, between them. Spark
 * comes with two notes of its author; at 60, Pierce I on Spark is set again with another.
 */
const CHANGES: Record<number, LevelChange[]> = {
	30: [
		{
			kind: 'skillAdded',
			id: 'Metadata/Items/Gems/SkillGemSpark',
			supportCount: 2,
			authorNotes: { notes: [plainText('Main skill'), plainText('Swap at 40')], more: 0 }
		},
		{ kind: 'passivesTaken', group: 'first', passiveCount: 12 },
		{
			kind: 'hintReplaced',
			hint: { slot: 'BodyArmour1', item: { kind: 'named', name: 'Sacramental Robe' } },
			before: { kind: 'named', name: 'Wyrmscale Coat' }
		}
	],
	60: [
		{
			kind: 'supportNoteChanged',
			id: 'Metadata/Items/Gems/SupportGemPierce',
			skill: 'Metadata/Items/Gems/SkillGemSpark',
			authorNotes: { notes: [plainText('Cast it on bosses')], more: 0 }
		}
	]
};

/**
 * A build that changes at 30 and at 60, kept in a core that gives the changes above, the same
 * from the file alone and along the tree.
 */
function changingBuild(): ReadBuild {
	const changeCounts = [
		{ level: 30, changeCount: 3 },
		{ level: 60, changeCount: 1 }
	];
	return {
		...openedBuild('Changes', [30, 60]),
		levels: { lowest: 1, highest: 100, markers: [30, 60], changeCounts, isSnapshot: false },
		kept: keptInTests({
			changesAt: (level) => ({ changes: CHANGES[level] ?? [], more: 0 }),
			changeCountsAlongTheTree: () => ({ counts: changeCounts })
		})
	};
}

/** The band of the build opened and shown at a level, at 960 pixels as the narrowest page. */
async function bandAt(level: number): Promise<void> {
	await page.viewport(960, 800);
	const build = changingBuild();
	openBuilds.open(build);
	openBuilds.showLevel(level);
	mountForTest(LevelBand, { target: document.body, props: { build } });
	flushSync();
}

/**
 * The band of a build of `count` changes at level 2, shown there: one line of them drawn, the
 * others counted, as the core gives a level past its bound.
 */
async function largeBandAt(count: number): Promise<void> {
	await page.viewport(960, 800);
	const changeCounts = [{ level: 2, changeCount: count }];
	const build: ReadBuild = {
		...openedBuild('Large'),
		levels: { lowest: 1, highest: 100, markers: [2], changeCounts, isSnapshot: false },
		kept: keptInTests({
			changesAt: () => ({ changes: CHANGES[60] ?? [], more: count - 1 }),
			changeCountsAlongTheTree: () => ({ counts: changeCounts })
		})
	};
	openBuilds.open(build);
	openBuilds.showLevel(2);
	mountForTest(LevelBand, { target: document.body, props: { build } });
	flushSync();
}

/** The window, none while it is closed. */
function changesWindow(): HTMLElement | null {
	return document.querySelector<HTMLElement>('[role="dialog"]');
}

/** What the window says: its title, then its lines, each as its words, but where it leads. */
function windowWords(): string[] {
	const parts = changesWindow()?.querySelectorAll('.title, li') ?? [];
	return [...parts].map((part) => {
		const words = part.cloneNode(true) as HTMLElement;
		words.querySelector('.leads')?.remove();
		return words.textContent.replaceAll(/\s+/g, ' ').trim();
	});
}

describe('the window of « N changes »', () => {
	it('opens under « N changes », its title and a line a change, the names and the marks of the gems from the game data', async () => {
		await bandAt(30);

		await page.getByRole('button', { name: '3 changes' }).click();

		await expect
			.element(page.getByRole('button', { name: '3 changes' }))
			.toHaveAttribute('aria-expanded', 'true');
		await expect.element(page.getByText('Spark', { exact: true })).toBeVisible();
		expect(windowWords()).toEqual([
			'3 changes at 30',
			'+ Skill Spark with 2 supports',
			'+ Passive 12 passives of Set I',
			'⇄ Gear Sacramental Robe Body · for Wyrmscale Coat'
		]);
		const marks = [...(changesWindow()?.querySelectorAll('.lines li .name') ?? [])].map(gemMarkIn);
		expect(marks).toEqual(['icon 4k-sorceressspark.webp', 'none', 'none']);
	});

	it('lists the changes along the tree once the game data are there, the passives of the ascendancy apart', async () => {
		await pageGameData.load();
		await page.viewport(960, 800);
		const ofTheAscendancy: LevelChange = {
			kind: 'passivesTaken',
			group: 'ascendancy',
			passiveCount: 2
		};
		const changeCounts = [{ level: 30, changeCount: 4 }];
		const build: ReadBuild = {
			...openedBuild('Changes', [30]),
			levels: { lowest: 1, highest: 100, markers: [30], changeCounts, isSnapshot: false },
			kept: keptInTests({
				changesAt: (level) => ({ changes: CHANGES[level] ?? [], more: 0 }),
				changesAlongTheTree: (_tree, level) => ({
					changes: [...(CHANGES[level] ?? []), ofTheAscendancy],
					more: 0
				}),
				changeCountsAlongTheTree: () => ({ counts: changeCounts })
			})
		};
		openBuilds.open(build);
		openBuilds.showLevel(30);
		mountForTest(LevelBand, { target: document.body, props: { build } });
		flushSync();

		await page.getByRole('button', { name: '4 changes' }).click();

		expect(windowWords()).toEqual([
			'4 changes at 30',
			'+ Skill Spark with 2 supports',
			'+ Passive 12 passives of Set I',
			'⇄ Gear Sacramental Robe Body · for Wyrmscale Coat',
			'+ Passive 2 passives of the ascendancy'
		]);
	});

	it('stays open as the level moves, its lines replaced, unseen where nothing changes', async () => {
		await bandAt(30);
		await page.getByRole('button', { name: '3 changes' }).click();

		await page.getByRole('button', { name: 'Next marker, level 60' }).click();
		expect(windowWords()).toEqual(['1 change at 60', 'Note Pierce I on Spark · new note']);
		expect(changesWindow()?.querySelector('.sign svg')).not.toBeNull();

		openBuilds.showLevel(45);
		flushSync();
		const unseen = changesWindow();
		expect(popup.isOpen('level-changes')).toBe(true);
		expect(unseen === null ? 'closed' : getComputedStyle(unseen).visibility).toBe('hidden');
	});

	it('closes with a second click on « N changes »', async () => {
		await bandAt(30);
		const changes = page.getByRole('button', { name: '3 changes' });

		await changes.click();
		await changes.click();

		expect(changesWindow()).toBeNull();
		await expect.element(changes).toHaveAttribute('aria-expanded', 'false');
	});

	it('hangs 3 pixels under the band, from the left edge of the column of the arrows, 440 pixels wide', async () => {
		// Without its pop, which grows it from a smaller size.
		await commands.setMotion('reduce');
		await bandAt(30);
		await page.getByRole('button', { name: '3 changes' }).click();
		const band = document.querySelector('.band')?.getBoundingClientRect();
		const column = document.querySelector('.steps')?.getBoundingClientRect();
		const window = changesWindow()?.getBoundingClientRect();

		expect([
			(window?.top ?? 0) - (band?.bottom ?? 0),
			(window?.left ?? 0) - (column?.left ?? 0),
			window?.width
		]).toEqual([3, 0, 440]);
	});

	it('shows the tab of a line with a click and closes, the tree staying on the Overview, a hint in the box', async () => {
		await bandAt(30);
		const changes = page.getByRole('button', { name: '3 changes' });
		const line = (name: string): ReturnType<typeof page.getByRole> =>
			page.getByRole('button', { name: new RegExp(name) });

		await changes.click();
		await line('Passive').click();
		expect([shownTab.current, changesWindow()]).toEqual(['overview', null]);
		await changes.click();
		await line('Gear').click();
		expect([shownTab.current, changesWindow(), chosenHint.current]).toEqual([
			'inventory',
			null,
			{
				kind: 'change',
				hint: { slot: 'BodyArmour1', item: { kind: 'named', name: 'Sacramental Robe' } }
			}
		]);
		await changes.click();
		await line('Passive').click();
		expect(shownTab.current).toBe('tree');
		await changes.click();
		await line('Skill').click();
		expect(shownTab.current).toBe('skills');
	});

	it('says where a line leads on hover, in place of what it hangs on', async () => {
		await bandAt(30);
		await page.getByRole('button', { name: '3 changes' }).click();
		const line = page.getByRole('button', { name: /Gear/ });
		const visibilities = (): string[] =>
			['.leads', '.detail'].map((part) => {
				const element = line.element().querySelector(part);
				return element === null ? 'none' : getComputedStyle(element).visibility;
			});

		expect([line.element().querySelector('.leads')?.textContent, ...visibilities()]).toEqual([
			'Inventory',
			'hidden',
			'visible'
		]);
		await line.hover();
		expect(visibilities()).toEqual(['visible', 'hidden']);
	});

	it('closes with Esc and with a click outside, not with a click on the band', async () => {
		document.addEventListener('click', hearClick);
		await bandAt(30);
		const changes = page.getByRole('button', { name: '3 changes' });

		await changes.click();
		hearKey(new KeyboardEvent('keydown', { key: 'Escape' }));
		flushSync();
		expect(changesWindow()).toBeNull();

		await changes.click();
		await page.getByRole('button', { name: 'Next marker, level 60' }).click();
		expect(windowWords()[0]).toBe('1 change at 60');
		await page.getByRole('button', { name: 'Previous marker, level 30' }).click();
		document.body.click();
		flushSync();
		expect(changesWindow()).toBeNull();
	});

	it('says the changes past its lines, its title counting them all', async () => {
		await largeBandAt(139_797);

		await page.getByRole('button', { name: '140k changes' }).click();

		expect(windowWords()).toEqual(['139,797 changes at 2', 'Note Pierce I on Spark · new note']);
		await expect.element(page.getByText('and 139,796 more changes', { exact: true })).toBeVisible();
	});

	it('writes « N changes » whole up to 9,999 and in thousands past it, inside its block, whole for a screen reader', async () => {
		const words: (string | null)[][] = [];
		for (const count of [9_999, 10_000, 139_797]) {
			await largeBandAt(count);
			const button = document.querySelector<HTMLElement>('.here.is-some');
			words.push([
				button?.textContent.trim() ?? null,
				document.getElementById(button?.getAttribute('aria-describedby') ?? '')?.textContent ??
					null,
				String((button?.scrollWidth ?? Infinity) <= (button?.clientWidth ?? 0))
			]);
			unmountEveryComponent();
			openBuilds.close('Large');
		}

		expect(words).toEqual([
			['9,999 changes', null, 'true'],
			['10k changes', '10,000 changes', 'true'],
			['140k changes', '139,797 changes', 'true']
		]);
	});
});

describe('the notes of the author on the lines of the window', () => {
	/** The card of the notes, once open: its title, then its notes. */
	async function openNoteCard(): Promise<string[]> {
		const card = document.querySelector<HTMLElement>('.pinned-card');
		await expect.poll(() => card?.classList.contains('is-open')).toBe(true);
		const parts = card?.querySelectorAll('.title-words, .note-text') ?? [];
		return [...parts].map((part) => part.textContent);
	}

	it('marks the notes of a gem after its name, their card just right of the window, centred on the mark, opaque', async () => {
		await bandAt(30);
		await page.getByRole('button', { name: '3 changes' }).click();
		const marks = [...(changesWindow()?.querySelectorAll('.lines li') ?? [])].map(
			(line) => line.querySelectorAll('.name .note-mark').length
		);
		const mark = changesWindow()?.querySelector<HTMLElement>('.name .note-mark');
		if (mark === null || mark === undefined) throw new Error('no mark');

		await userEvent.hover(mark);

		expect(marks).toEqual([1, 0, 0]);
		expect(await openNoteCard()).toEqual(['Spark', 'Main skill', 'Swap at 40']);
		const card = document.querySelector('.pinned-card')?.getBoundingClientRect();
		const window = changesWindow()?.getBoundingClientRect();
		const box = mark.getBoundingClientRect();
		expect(card?.left).toBeCloseTo((window?.right ?? 0) + 8, 0);
		expect(((card?.top ?? 0) + (card?.bottom ?? 0)) / 2).toBeCloseTo((box.top + box.bottom) / 2, 0);
		const head = document.querySelector('.pinned-card .head');
		expect(head && getComputedStyle(head).backgroundColor).toBe(tokenColour('--card-body'));
	});

	it('keeps the mark after a name too long for its line, the name cut', () => {
		const line = document.createElement('div');
		line.style.cssText = 'display: flex; width: 160px';
		document.body.append(line);
		mountForTest(ChangeName, {
			target: line,
			props: {
				line: {
					sign: 'added',
					category: 'skill',
					name: 'Metadata/Items/Gems/SkillGemOfAnotherVersionWithAVeryLongId',
					detail: undefined,
					authorNotes: { place: undefined, notes: [plainText('Main skill')], more: 0 },
					leadsTo: { tab: 'skills' }
				},
				noteMarkHover: { onpointerenter: () => undefined, onpointerleave: () => undefined }
			}
		});
		flushSync();

		const mark = line.querySelector('.note-mark')?.getBoundingClientRect();
		const words = line.querySelector('.words');
		expect([mark?.width, (mark?.right ?? Infinity) <= line.getBoundingClientRect().right]).toEqual([
			12,
			true
		]);
		expect(words && words.scrollWidth > words.clientWidth).toBe(true);
	});

	it('draws the sign of a note taken off a gem as the mark of a note that opens nothing', () => {
		const opened: string[] = [];
		mountForTest(ChangeSign, {
			target: document.body,
			props: {
				line: { sign: 'note' },
				noteMarkHover: {
					onpointerenter: () => opened.push('card'),
					onpointerleave: () => undefined
				}
			}
		});
		flushSync();
		const sign = document.querySelector('.sign');

		sign?.querySelector('svg')?.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }));

		expect([
			sign?.querySelector('svg') !== null,
			sign?.querySelector('.note-mark'),
			opened
		]).toEqual([true, null, []]);
	});

	it('opens the card of a note set again from its sign, the skill of a support as its place, and closes it when the level moves', async () => {
		await bandAt(60);
		await page.getByRole('button', { name: '1 change' }).click();
		const sign = changesWindow()?.querySelector<HTMLElement>('.sign .note-mark');
		if (sign === null || sign === undefined) throw new Error('no mark');

		await userEvent.hover(sign);

		expect(await openNoteCard()).toEqual(['Spark · Pierce I', 'Cast it on bosses']);
		expect(changesWindow()?.querySelectorAll('.name .note-mark')).toHaveLength(0);
		openBuilds.showLevel(30);
		flushSync();
		expect(document.querySelector('.pinned-card')?.classList.contains('is-open')).toBe(false);
	});
});
