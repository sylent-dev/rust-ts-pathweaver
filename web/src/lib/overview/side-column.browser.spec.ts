// The right column of the Overview in a real browser: the rows of the skills at the level, named
// from the game data, the skill a spirit gem triggers under it, and the title that leads to the
// Skills tab.

import { flushSync } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import type { ShownChanges, ShownSkills } from '#lib/core.ts';
import { shownTab } from '#lib/page/build-tab.svelte.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { popup } from '#lib/page/popup.svelte.ts';
import { openBuilds } from '#lib/page/open-builds.svelte.ts';
import { hearClick, hearKey } from '#lib/page/page-events.ts';
import { plainText } from '#lib/markup/plain-text.test-helper.ts';
import { passivesTaken } from '#lib/level/level-changes.test-helper.ts';
import { keptInTests, openedBuild } from '#lib/page/opened-build.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import '#lib/style/tokens.css';
import { MORE_SKILLS_LINE_PIXELS } from '#lib/skills/folded-skills.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { shownSkill, shownSupport } from '#lib/skills/shown-skills.test-helper.ts';
import { gemMarkIn } from '#lib/skills/gem-mark.test-helper.ts';
import SideColumn from './SideColumn.svelte';

const BONESHATTER_ID = 'Metadata/Items/Gems/SkillGemBoneshatter';
const BRUTALITY_ID = 'Metadata/Items/Gems/SupportGemBrutality';
const CAST_ON_CRITICAL_ID = 'Metadata/Items/Gems/SkillGemCastOnCritical';
const COMET_ID = 'Metadata/Items/Gems/SkillGemComet';
const UNKNOWN_SUPPORT_ID = 'Metadata/Items/Gems/SupportGemOfAnotherVersion';

afterEach(async () => {
	unmountEveryComponent();
	await resetPageState();
	document.body.replaceChildren();
	document.body.removeAttribute('style');
});

/**
 * The skills of the build at each level: Boneshatter alone before 59, its note « Main skill »,
 * then Cast on Critical too, both with Brutality, new on Boneshatter at 61; Comet, which Cast on
 * Critical triggers, new under it at 62.
 */
function skillsAt(level: number): ShownSkills {
	const boneshatter = shownSkill(
		BONESHATTER_ID,
		[shownSupport(BRUTALITY_ID, { isNew: level === 61 }), shownSupport(UNKNOWN_SUPPORT_ID)],
		{ note: plainText('Main skill') }
	);
	const castOnCritical = shownSkill(
		CAST_ON_CRITICAL_ID,
		[shownSupport(COMET_ID, { isNew: level === 62 }), shownSupport(BRUTALITY_ID)],
		{ isNew: level === 59 }
	);
	return { skills: level < 59 ? [boneshatter] : [boneshatter, castOnCritical] };
}

/**
 * What changes at each level: Cast on Critical comes at 59 with its two supports and a note of its
 * author, « Big hits »; Brutality comes
 * onto Boneshatter at 30 beside 7 passives taken, and at 61, where Cast on Critical has a
 * Brutality of its own; Comet comes alone onto Cast on Critical at 62; nothing else.
 */
function changesAt(level: number): ShownChanges {
	switch (level) {
		case 59:
			return {
				changes: [
					{
						kind: 'skillAdded',
						id: CAST_ON_CRITICAL_ID,
						supportCount: 2,
						authorNotes: { notes: [plainText('Big hits')], more: 0 }
					}
				],
				more: 0
			};
		case 61:
			return {
				changes: [
					{
						kind: 'supportAdded',
						id: BRUTALITY_ID,
						skill: BONESHATTER_ID,
						authorNotes: { notes: [], more: 0 }
					}
				],
				more: 0
			};
		case 62:
			return {
				changes: [
					{
						kind: 'supportAdded',
						id: COMET_ID,
						skill: CAST_ON_CRITICAL_ID,
						authorNotes: { notes: [], more: 0 }
					}
				],
				more: 0
			};
		case 30:
			return {
				changes: [
					{
						kind: 'supportAdded',
						id: BRUTALITY_ID,
						skill: BONESHATTER_ID,
						authorNotes: { notes: [], more: 0 }
					},
					...[1, 2, 3, 4, 5].map(passivesTaken),
					passivesTaken(6)
				],
				more: 1
			};
		default:
			return { changes: [], more: 0 };
	}
}

/**
 * The column of the build at this level, the game data of the page loaded; a build open, its
 * level following that of the open builds, when one is given.
 */
async function columnAt(
	level: number,
	openBuild?: Parameters<typeof openBuilds.open>[0] & { kept: ReturnType<typeof keptInTests> }
): Promise<HTMLElement> {
	await pageGameData.load();
	const target = document.createElement('div');
	document.body.append(target);
	const build = openBuild ?? { ...openedBuild('key'), kept: keptInTests({ changesAt, skillsAt }) };
	mountForTest(SideColumn, {
		target,
		props: {
			build,
			get level() {
				return openBuilds.level ?? level;
			}
		}
	});
	flushSync();
	return target;
}

/**
 * The column of the build open and shown at this level, which the level of the open builds moves,
 * the game data of the page loaded.
 */
async function columnOfTheBuildShownAt(level: number): Promise<HTMLElement> {
	const build = { ...openedBuild('key'), kept: keptInTests({ changesAt, skillsAt }) };
	openBuilds.open(build);
	openBuilds.showLevel(level);
	return columnAt(level, build);
}

/**
 * The height the drawer of the inventory takes from the skills, its bar alone: the drawer less the
 * padding of the column it covers.
 */
async function drawerHeightInPixels(): Promise<number> {
	const target = await columnAt(1);
	const column = target.querySelector('aside');
	const drawer = target.querySelector<HTMLElement>('.drawer-place');
	if (column === null || drawer === null) {
		throw new Error('the column or its drawer is missing');
	}
	const height = drawer.offsetHeight - Number.parseFloat(getComputedStyle(column).paddingBottom);
	unmountEveryComponent();
	target.remove();
	return height;
}

/** The elements of the column that move, by their classes. */
function moving(column: HTMLElement): string[] {
	return column
		.getAnimations({ subtree: true })
		.map((animation) =>
			animation.effect instanceof KeyframeEffect && animation.effect.target instanceof Element
				? animation.effect.target.className.replace(/\s*svelte-\S+/g, '')
				: ''
		);
}

/** Each row: its words, and the names of the supports it marks at the right. */
function rowsOf(column: HTMLElement): [string, string[]][] {
	return [...column.querySelectorAll('.skills li')].map((row) => [
		row.querySelector('.name')?.textContent ?? '',
		[...row.querySelectorAll('.support-gem')].map((mark) => mark.getAttribute('aria-label') ?? '')
	]);
}

describe('the right column of the Overview', () => {
	it('has a row per skill at the level, named from the game data, its supports marked at the right', async () => {
		const column = await columnAt(58);

		expect(rowsOf(column)).toEqual([
			['Boneshatter', ['Brutality I', 'SupportGemOfAnotherVersion']]
		]);
		expect([...column.querySelectorAll('.support-gem')].map(gemMarkIn)).toEqual([
			'icon support-4k-brutalitysupport.webp',
			'?'
		]);
	});

	it('puts the skill a spirit gem triggers in a row of its own under it, after « ↳ »', async () => {
		const column = await columnAt(59);

		expect(rowsOf(column)).toEqual([
			['Boneshatter', ['Brutality I', 'SupportGemOfAnotherVersion']],
			['Cast on Critical', ['Brutality I']],
			['Comet', []]
		]);
		const cometRow = column.querySelectorAll('.skills li')[2];
		expect(cometRow?.classList).toContain('is-triggered');
		expect(cometRow?.querySelector('.hook')?.textContent).toBe('↳');
	});

	it('leads to the Skills tab by its title', async () => {
		const column = await columnAt(59);

		column.querySelector<HTMLButtonElement>('.title button')?.click();

		expect(shownTab.current).toBe('skills');
	});

	it('says what is new at the level, each line its sign, the mark of its gem, its name and what it hangs on', async () => {
		const column = await columnAt(59);

		expect(column.querySelector('h2')?.textContent).toBe('New at 59');
		const line = column.querySelector('.lines li');
		expect(
			[...(line?.children ?? [])].map((part) => part.textContent.replace(/\s+/g, ' ').trim())
		).toEqual(['+', 'Cast on Critical', 'with 2 supports']);
		expect(gemMarkIn(line)).toBe('icon 4k-castoncritskill.webp');
	});

	it('marks the notes of a gem after the name of its line, their card beside the column, centred on the mark, see-through', async () => {
		// Low enough in the window for a card centred on the mark.
		await page.viewport(1280, 800);
		document.body.style.paddingTop = '300px';
		const column = await columnAt(59);
		const mark = column.querySelector<HTMLElement>('.lines .name .note-mark');
		if (mark === null) throw new Error('no mark');
		mark.dispatchEvent(new PointerEvent('pointerenter'));
		flushSync();

		// The card of the note alone opens, whatever the order of the cards of the page.
		await expect.poll(() => document.querySelectorAll('.pinned-card.is-open').length).toBe(1);
		const card = document.querySelector<HTMLElement>('.pinned-card.is-open');
		const parts = card?.querySelectorAll('.title-words, .note-text') ?? [];
		expect([...parts].map((part) => part.textContent)).toEqual(['Cast on Critical', 'Big hits']);
		// The column of the test lies at the left of the window: the card, without room on its
		// left, lies just right of it.
		const cardBox = card?.getBoundingClientRect();
		const box = mark.getBoundingClientRect();
		const side = column.querySelector('aside')?.getBoundingClientRect();
		expect(cardBox?.left).toBeCloseTo((side?.right ?? 0) + 8, 0);
		expect(((cardBox?.top ?? 0) + (cardBox?.bottom ?? 0)) / 2).toBeCloseTo(
			(box.top + box.bottom) / 2,
			0
		);
		const head = card?.querySelector('.head');
		expect(head && getComputedStyle(head).backgroundColor).toMatch(/ 0\.9\)$/);
	});

	it('shows one card of a note at a time, from a line of « New at N » to a row of the skills', async () => {
		const column = await columnAt(59);
		const lineMark = column.querySelector('.lines .note-mark');
		const rowMark = column.querySelector('.skills .note-mark');

		lineMark?.dispatchEvent(new PointerEvent('pointerenter'));
		lineMark?.dispatchEvent(new PointerEvent('pointerleave'));
		rowMark?.dispatchEvent(new PointerEvent('pointerenter'));
		flushSync();

		const open = [...document.querySelectorAll('.pinned-card.is-open')];
		expect(open.map((card) => card.querySelector('.title-words')?.textContent)).toEqual([
			'Boneshatter'
		]);
	});

	it('says « Nothing new at N » at a level where nothing changes', async () => {
		const column = await columnAt(60);

		expect(column.querySelector('h2')?.textContent).toBe('Nothing new at 60');
		expect(column.querySelector('.lines')).toBeNull();
	});

	it('says what is new along the tree, the passives of the ascendancy that the file alone would not tell apart', async () => {
		const column = await columnAt(60, {
			...openedBuild('key'),
			kept: keptInTests({
				changesAt,
				skillsAt,
				changesAlongTheTree: (_tree, level) =>
					level === 60
						? {
								changes: [{ kind: 'passivesTaken', group: 'ascendancy', passiveCount: 2 }],
								more: 0
							}
						: changesAt(level)
			})
		});

		expect([
			column.querySelector('h2')?.textContent,
			column.querySelector('.lines li')?.textContent.replace(/\s+/g, ' ').trim()
		]).toEqual(['New at 60', '+ 2 passives of the ascendancy']);
	});

	it('draws six lines, then « and N more changes », which opens the window of « N changes »', async () => {
		const column = await columnAt(30);

		expect(column.querySelectorAll('.lines li')).toHaveLength(6);
		const more = column.querySelector<HTMLButtonElement>('.more');
		expect(more?.textContent.trim()).toBe('and 2 more changes');
	});

	it('opens the window by « and N more changes », in the order the browser sends the events', async () => {
		document.addEventListener('click', hearClick);
		document.addEventListener('keydown', hearKey);
		try {
			const column = await columnAt(30);
			const more = page.elementLocator(column).getByRole('button', { name: 'and 2 more changes' });
			const title = page.elementLocator(column).getByRole('heading', { name: 'New at 30' });

			await more.click();
			const openedByItsLink = popup.openName;
			await title.click();
			const closedByAClickOutside = popup.openName;
			await more.click();
			await userEvent.keyboard('{Escape}');
			const closedByEscape = popup.openName;
			popup.toggle('builds-menu');
			await more.click();

			expect([openedByItsLink, closedByAClickOutside, closedByEscape, popup.openName]).toEqual([
				'level-changes',
				undefined,
				undefined,
				'level-changes'
			]);
		} finally {
			document.removeEventListener('click', hearClick);
			document.removeEventListener('keydown', hearKey);
		}
	});

	it('lights the gem of a line that comes in its row while the pointer is on the line', async () => {
		const column = await columnAt(59);
		const line = column.querySelector('.lines li');
		const castOnCritical = (): Element | null | undefined =>
			column.querySelectorAll('.skills li')[1]?.querySelector('.skill-gem');

		line?.dispatchEvent(new PointerEvent('pointerenter'));
		flushSync();
		const lit = castOnCritical()?.classList.contains('is-lit');
		line?.dispatchEvent(new PointerEvent('pointerleave'));
		flushSync();

		expect([lit, castOnCritical()?.classList.contains('is-lit')]).toEqual([true, false]);
		expect(column.querySelectorAll('.is-lit')).toHaveLength(0);
	});

	it('lights up the title of « New at N » and the gems that come once the level changes, not at first', async () => {
		const column = await columnOfTheBuildShownAt(58);
		const atFirst = moving(column);

		openBuilds.showLevel(59);
		flushSync();

		expect([atFirst, moving(column).sort()]).toEqual([
			[],
			['skill-gem is-new', 'title title-font']
		]);
	});

	it('lights the support of a line on the skill it comes onto only, the same support on another skill dark', async () => {
		const column = await columnAt(61);
		const line = column.querySelector('.lines li');

		line?.dispatchEvent(new PointerEvent('pointerenter'));
		flushSync();

		const litRows = [...column.querySelectorAll('.skills li')].map(
			(row) => row.querySelectorAll('.is-lit').length
		);
		expect(litRows).toEqual([1, 0, 0]);
		expect(column.querySelector('.skills li .support-gem.is-lit')?.getAttribute('aria-label')).toBe(
			'Brutality I'
		);
	});

	it('lights up a support that comes once the level changes', async () => {
		const column = await columnOfTheBuildShownAt(60);

		openBuilds.showLevel(61);
		flushSync();

		expect(moving(column).sort()).toEqual(['support-gem is-new', 'title title-font']);
	});

	it('brightens the icon of a gem that comes rather than whitening it', async () => {
		const column = await columnOfTheBuildShownAt(60);

		openBuilds.showLevel(61);
		flushSync();

		const filters = column
			.querySelector('.support-gem.is-new')
			?.getAnimations()
			.flatMap((animation) =>
				animation.effect instanceof KeyframeEffect
					? animation.effect.getKeyframes().map((keyframe) => String(keyframe.filter))
					: []
			);
		expect(filters?.map((filter) => filter.split(' drop-shadow')[0])).toEqual(['brightness(1.3)']);
	});

	it('lights up the skill a spirit gem triggers when it comes alone under its skill', async () => {
		const column = await columnOfTheBuildShownAt(61);

		openBuilds.showLevel(62);
		flushSync();

		expect(moving(column).sort()).toEqual(['skill-gem is-new', 'title title-font']);
		expect(column.querySelector('.is-new')?.closest('li')?.classList).toContain('is-triggered');
	});

	it('lights the skill a spirit gem triggers in its row while the pointer is on its line', async () => {
		const column = await columnAt(62);
		const line = column.querySelector('.lines li');

		line?.dispatchEvent(new PointerEvent('pointerenter'));
		flushSync();

		const litRows = [...column.querySelectorAll('.skills li')].map(
			(row) => row.querySelectorAll('.is-lit').length
		);
		expect(litRows).toEqual([0, 0, 1]);
	});

	it('lights up nothing when the level changes to one where nothing is new', async () => {
		const column = await columnOfTheBuildShownAt(59);

		openBuilds.showLevel(60);
		flushSync();

		expect(moving(column)).toEqual([]);
	});

	it('lights up nothing when the system asks for less motion', async () => {
		await commands.setMotion('reduce');
		const column = await columnOfTheBuildShownAt(58);

		openBuilds.showLevel(59);
		flushSync();

		expect(moving(column)).toEqual([]);
	});

	it('folds the last skills it has no room for under « and N more skills », a link to the Skills tab', async () => {
		await pageGameData.load();
		// Cast on Critical, its row and that of Comet, then 10 rows of Boneshatter: 12 rows of 22
		// pixels under « Nothing new at 1 » and « Skills ».
		const skills = [
			shownSkill(CAST_ON_CRITICAL_ID, [shownSupport(COMET_ID)]),
			...Array.from({ length: 10 }, () => shownSkill(BONESHATTER_ID))
		];
		const kept = keptInTests({ skillsAt: () => ({ skills }) });
		const columnOfHeight = (heightInPixels: number): HTMLElement => {
			const target = document.createElement('div');
			target.style.cssText = `display: flex; height: ${heightInPixels}px`;
			document.body.append(target);
			mountForTest(SideColumn, {
				target,
				props: { build: { ...openedBuild('key'), kept }, level: 1 }
			});
			flushSync();
			return target;
		};
		const unfoldedRows = (column: HTMLElement): number =>
			[...column.querySelectorAll('.skills li')].filter(
				(row) => getComputedStyle(row).visibility === 'visible'
			).length;

		const roomy = columnOfHeight(1000);
		expect([unfoldedRows(roomy), roomy.querySelector('.more')]).toEqual([12, null]);
		unmountEveryComponent();
		roomy.remove();

		const low = columnOfHeight(250);
		const more = low.querySelector<HTMLButtonElement>('.more');
		const unfolded = unfoldedRows(low);
		// 11 skills, the rows unfolded holding that of Comet besides theirs.
		const unfoldedSkills = unfolded - 1;
		expect(more?.textContent.trim()).toBe(`and ${11 - unfoldedSkills} more skills`);
		const lastUnfoldedRow = [...low.querySelectorAll('.skills li')][unfolded - 1];
		expect(more?.getBoundingClientRect().top).toBeGreaterThanOrEqual(
			lastUnfoldedRow?.getBoundingClientRect().bottom ?? Infinity
		);
		// The room of the rows, under « New at N » and above the padding of the column.
		const roomBottom = low.querySelector('.room')?.getBoundingClientRect().bottom ?? 0;
		expect(more?.getBoundingClientRect().bottom).toBeLessThanOrEqual(roomBottom);
		// As many as the room holds: the first row folded wouldn't have fit above the link.
		const firstFoldedRow = [...low.querySelectorAll('.skills li')][unfolded];
		expect(
			(firstFoldedRow?.getBoundingClientRect().bottom ?? 0) + MORE_SKILLS_LINE_PIXELS
		).toBeGreaterThan(roomBottom);
		more?.click();
		expect(shownTab.current).toBe('skills');
	});

	it('folds a skill with the rows it triggers', async () => {
		await pageGameData.load();
		const skills = [
			...Array.from({ length: 4 }, () => shownSkill(BONESHATTER_ID)),
			shownSkill(CAST_ON_CRITICAL_ID, [shownSupport(COMET_ID)])
		];
		const kept = keptInTests({ skillsAt: () => ({ skills }) });
		const target = document.createElement('div');
		// Room for « Nothing new at 1 », « Skills » and 5 rows above the bar of the inventory: not
		// for the 6 rows, so the last skill folds with the row of Comet.
		target.style.cssText = `display: flex; height: ${210 + (await drawerHeightInPixels())}px`;
		document.body.append(target);
		mountForTest(SideColumn, {
			target,
			props: { build: { ...openedBuild('key'), kept }, level: 1 }
		});
		flushSync();

		const visibilities = [...target.querySelectorAll('.skills li')].map(
			(row) => getComputedStyle(row).visibility
		);
		expect(visibilities.slice(-2)).toEqual(['hidden', 'hidden']);
		expect(target.querySelector('.more')?.textContent.trim()).toBe('and 1 more skill');
	});

	it('has no « New at N » for a snapshot, its skills from its top, the bar of the inventory kept', async () => {
		await pageGameData.load();
		const target = document.createElement('div');
		document.body.append(target);
		const snapshot = openedBuild('key');
		const build = {
			...snapshot,
			levels: { ...snapshot.levels, isSnapshot: true },
			kept: keptInTests({ changesAt, skillsAt })
		};
		mountForTest(SideColumn, { target, props: { build, level: 59 } });
		flushSync();

		expect([...target.querySelectorAll('h2')].map((title) => title.textContent.trim())).toEqual([
			'Skills',
			'Inventory'
		]);
	});

	it('folds the skills again when the room changes its height, the level the same', async () => {
		await pageGameData.load();
		const skills = Array.from({ length: 12 }, () => shownSkill(BONESHATTER_ID));
		const kept = keptInTests({ skillsAt: () => ({ skills }) });
		const target = document.createElement('div');
		target.style.cssText = 'display: flex; height: 1000px';
		document.body.append(target);
		mountForTest(SideColumn, {
			target,
			props: { build: { ...openedBuild('key'), kept }, level: 1 }
		});
		flushSync();
		/** Whether « and N more skills » is there, once the column has been measured again. */
		const hasMoreSkills = async (): Promise<boolean> => {
			await new Promise((resolve) => requestAnimationFrame(resolve));
			flushSync();
			return target.querySelector('.more') !== null;
		};

		const atFirst = await hasMoreSkills();
		target.style.height = '250px';
		const lower = await hasMoreSkills();
		target.style.height = '1000px';
		const higherAgain = await hasMoreSkills();

		expect([atFirst, lower, higherAgain]).toEqual([false, true, false]);
	});
});
