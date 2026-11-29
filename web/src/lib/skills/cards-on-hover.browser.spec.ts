// The cards of the gems and of the notes on hover in a real browser, where they lie and when they
// close: in the right column of the Overview, above a support or left of the column for a skill
// and a note; in the Skills tab, just right of the gem or of the mark of the note; the card of a
// note over that of a gem,
// open while the pointer is on them, closed 200 ms after it leaves, at once on a scroll.

import { flushSync, mount, unmount } from 'svelte';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import {
	loadCore,
	type MarkupText,
	type ShownSkills,
	type ShownSupport,
	type GemHeldLevels
} from '#lib/core.ts';
import { CARD_GRACE_MS } from '#lib/cards/card-on-hover.svelte.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { openBuilds } from '#lib/page/open-builds.svelte.ts';
import { keptInTests, openedBuild } from '#lib/page/opened-build.test-helper.ts';
import '#lib/style/base.css';
import '#lib/style/tokens.css';
import { GemAndNoteCards } from './gem-and-note-cards.svelte.ts';
import PinnedGemAndNoteCards from './PinnedGemAndNoteCards.svelte';
import SkillRows from './SkillRows.svelte';
import SkillsTab from './SkillsTab.svelte';

const BONESHATTER_ID = 'Metadata/Items/Gems/SkillGemBoneshatter';
const BRUTALITY_ID = 'Metadata/Items/Gems/SupportGemBrutality';
const CAST_ON_CRITICAL_ID = 'Metadata/Items/Gems/SkillGemCastOnCritical';
const COMET_ID = 'Metadata/Items/Gems/SkillGemComet';
const UNKNOWN_SUPPORT_ID = 'Metadata/Items/Gems/SupportGemOfAnotherVersion';
/** Held from the start to the last level, as most gems of these tests. */
const FROM_THE_START: GemHeldLevels = { since: { kind: 'theStart' }, until: undefined };
const WINDOW = { width: 1280, height: 800 };

let mounted: ReturnType<typeof mount> | undefined;
/** The cards of the rows of the column, which the column draws in the page. */
let mountedCardsOfRows: ReturnType<typeof mount> | undefined;

beforeAll(async () => {
	await loadCore();
	await pageGameData.load();
});

/** Takes what a test mounted off the page, and its card. */
function unmountAll(): void {
	if (mounted !== undefined) {
		void unmount(mounted);
		mounted = undefined;
	}
	if (mountedCardsOfRows !== undefined) {
		void unmount(mountedCardsOfRows);
		mountedCardsOfRows = undefined;
	}
	document.body.replaceChildren();
}

afterEach(async () => {
	await commands.setMotion('no-preference');
	for (const build of openBuilds.all) {
		openBuilds.close(build.contentKey);
	}
	await userEvent.unhover(document.body);
	unmountAll();
});

/** A note of one text without a style. */
const noteOf = (text: string): MarkupText => ({
	pieces: [
		{
			kind: 'text',
			text,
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
});

const support = (id: string, note?: string): ShownSupport => ({
	id,
	held: FROM_THE_START,
	note: note === undefined ? undefined : noteOf(note),
	isNew: false
});

/**
 * Boneshatter, its note « Main skill », with Brutality, its note « Swap at 40 », new at 40, and a
 * support of another version; then Cast on Critical with Comet, its note « Big hits », and
 * Brutality.
 */
function skillsAt(level: number): ShownSkills {
	const skill = (id: string, supports: ShownSupport[], note?: string) => ({
		id,
		held: FROM_THE_START,
		note: note === undefined ? undefined : noteOf(note),
		isNew: false,
		supports
	});
	return {
		skills: [
			skill(
				BONESHATTER_ID,
				[
					{
						...support(BRUTALITY_ID, 'Swap at 40'),
						held:
							level === 40 ? { since: { kind: 'comesAtLevel' }, until: undefined } : FROM_THE_START
					},
					support(UNKNOWN_SUPPORT_ID)
				],
				'Main skill'
			),
			skill(CAST_ON_CRITICAL_ID, [support(COMET_ID, 'Big hits'), support(BRUTALITY_ID)])
		]
	};
}

/**
 * A column of 330 pixels at the right of the window, 300 pixels from its top, so that a card has
 * room above its first row, its rows of the skills at the level of the open builds, or at 40.
 */
async function rowsInColumn(): Promise<HTMLElement> {
	await page.viewport(WINDOW.width, WINDOW.height);
	const column = document.createElement('aside');
	Object.assign(column.style, {
		position: 'fixed',
		top: '300px',
		right: '0',
		width: '330px',
		height: '480px',
		padding: '12px 12px 12px 14px',
		boxSizing: 'border-box'
	});
	document.body.append(column);
	const cards = new GemAndNoteCards();
	mountedCardsOfRows = mount(PinnedGemAndNoteCards, { target: document.body, props: { cards } });
	mounted = mount(SkillRows, {
		target: column,
		props: {
			build: { kept: keptInTests(undefined, skillsAt) },
			get level() {
				return openBuilds.level ?? 40;
			},
			litGem: undefined,
			column,
			cards
		}
	});
	flushSync();
	return column;
}

/**
 * The Skills tab at level 40 in a window of this width, 250 pixels from its top and 480 high, so
 * that a card centred on a gem has room above it and the page never scrolls.
 */
async function skillsTab(windowWidth = WINDOW.width): Promise<HTMLElement> {
	unmountAll();
	await page.viewport(windowWidth, WINDOW.height);
	const target = document.createElement('div');
	target.style.container = 'window / inline-size';
	target.style.marginTop = '250px';
	target.style.setProperty('--build-tab-height', '480px');
	document.body.append(target);
	mounted = mount(SkillsTab, {
		target,
		props: { build: { kept: keptInTests(undefined, skillsAt) }, level: 40 }
	});
	flushSync();
	return target;
}

/** The element of this selector, the nth of them, or a failure. */
function nth(root: ParentNode, selector: string, index = 0): HTMLElement {
	const element = root.querySelectorAll<HTMLElement>(selector)[index];
	if (element === undefined) throw new Error(`no ${selector} #${String(index)}`);
	return element;
}

/** The card of the gems of the page, or of the notes, open or not. */
const pinnedCard = (kind: 'gem' | 'note' = 'gem'): HTMLElement =>
	nth(document, '.pinned-card', kind === 'gem' ? 0 : 1);

/** Whether the card of the gems, or of the notes, is open. */
const isOpen = (kind: 'gem' | 'note' = 'gem'): boolean =>
	pinnedCard(kind).classList.contains('is-open');

/** The title of the card of the gems, or of the notes, once open, its place included. */
async function openCardTitle(kind: 'gem' | 'note' = 'gem'): Promise<string> {
	await expect.poll(() => isOpen(kind)).toBe(true);
	return nth(pinnedCard(kind), '.title-words').textContent;
}

/** A pointer event sent to an element at once, without the round trip of a hover of Playwright. */
function movePointer(type: 'pointerenter' | 'pointerleave', element: Element): void {
	element.dispatchEvent(new PointerEvent(type));
}

/** The note of the card of the notes. */
const cardNote = (): string => nth(pinnedCard('note'), '.note .author-text').textContent;

/** The shade of the head of a card: opaque, or see-through as `color(… / 0.9)`. */
const headShade = (kind: 'gem' | 'note' = 'gem') =>
	getComputedStyle(nth(pinnedCard(kind), '.head')).backgroundColor;

describe('the cards of the gems of the right column', () => {
	it('show a support just above its row, its right edge on its mark, opaque over the rows', async () => {
		const column = await rowsInColumn();
		const mark = nth(column, '.support-gem');

		await userEvent.hover(mark);

		expect(await openCardTitle()).toBe('Brutality I');
		const card = pinnedCard().getBoundingClientRect();
		const row = nth(column, '.skill').getBoundingClientRect();
		expect(card.bottom).toBeCloseTo(row.top - 6, 0);
		expect(card.right).toBeCloseTo(mark.getBoundingClientRect().right, 0);
		expect(headShade()).not.toContain('/');
	});

	it('show a skill, by its mark or its name, just left of the column, centred on its row, see-through over the tree', async () => {
		const column = await rowsInColumn();
		for (const carrier of [nth(column, '.skill-gem'), nth(column, '.name')]) {
			await userEvent.hover(carrier);

			expect(await openCardTitle()).toBe('Boneshatter');
			const card = pinnedCard().getBoundingClientRect();
			const row = nth(column, '.skill').getBoundingClientRect();
			expect(card.right).toBeCloseTo(column.getBoundingClientRect().left - 8, 0);
			expect((card.top + card.bottom) / 2).toBeCloseTo((row.top + row.bottom) / 2, 0);
			expect(headShade()).toMatch(/ 0\.9\)$/);
		}
	});

	it('show the skill a spirit gem triggers left of the column, and an unknown support by its place in the file', async () => {
		const column = await rowsInColumn();

		await userEvent.hover(nth(column, '.is-triggered .name'));
		expect(await openCardTitle()).toBe('Comet');

		await userEvent.hover(nth(column, '.support-gem', 1));
		expect(await openCardTitle()).toBe('SupportGemOfAnotherVersion');
		expect(nth(pinnedCard(), '.subtitle').textContent).toBe('Support gem');
	});

	it('lie at the end of the page, so that the column, which cuts what overflows it, never cuts them', async () => {
		const column = await rowsInColumn();
		await userEvent.hover(nth(column, '.support-gem'));
		await openCardTitle();

		expect(pinnedCard().parentElement).toBe(document.body);
	});
});

describe('the notes of the right column', () => {
	it('mark the note of a skill and of the skill a spirit gem triggers after its name, never a support', async () => {
		const column = await rowsInColumn();

		expect(
			[...column.querySelectorAll('.skill')].map((row) => [
				row.querySelector('.name')?.textContent,
				row.querySelectorAll('.note-mark').length
			])
		).toEqual([
			['Boneshatter', 1],
			['Cast on Critical', 0],
			['Comet', 1]
		]);
		const mark = nth(column, '.note-mark');
		expect(mark.getAttribute('aria-label')).toBe('A note of the author');
		expect(mark.previousElementSibling?.textContent).toBe('Boneshatter');
	});

	it('show the card of a note just left of the column, centred on its mark, see-through over the tree', async () => {
		const column = await rowsInColumn();
		const mark = nth(column, '.note-mark');

		await userEvent.hover(mark);

		expect(await openCardTitle('note')).toBe('Boneshatter');
		expect(cardNote()).toBe('Main skill');
		const card = pinnedCard('note').getBoundingClientRect();
		const box = mark.getBoundingClientRect();
		expect(card.right).toBeCloseTo(column.getBoundingClientRect().left - 8, 0);
		expect((card.top + card.bottom) / 2).toBeCloseTo((box.top + box.bottom) / 2, 0);
		expect(headShade('note')).toMatch(/ 0\.9\)$/);
	});

	it('draw the card of a note over that of its skill, each closing on its own', async () => {
		const column = await rowsInColumn();

		await userEvent.hover(nth(column, '.name'));
		expect(await openCardTitle()).toBe('Boneshatter');
		await userEvent.hover(nth(column, '.note-mark'));

		expect(await openCardTitle('note')).toBe('Boneshatter');
		expect(pinnedCard('note').compareDocumentPosition(pinnedCard())).toBe(
			Node.DOCUMENT_POSITION_PRECEDING
		);
		await expect.poll(() => isOpen()).toBe(false);
		expect(isOpen('note')).toBe(true);
	});

	it('lets the pointer reach the card of a note across the name of its skill', async () => {
		const column = await rowsInColumn();
		const mark = nth(column, '.note-mark');
		await userEvent.hover(mark);
		await openCardTitle('note');

		// The way from the mark to the card in one go, as two hovers of Playwright may take longer
		// than the delay of the card on a slow machine.
		const name = nth(column, '.name');
		movePointer('pointerleave', mark);
		movePointer('pointerenter', name);
		movePointer('pointerleave', name);
		movePointer('pointerenter', pinnedCard('note'));
		flushSync();
		expect(isOpen()).toBe(true);
		expect(isOpen('note')).toBe(true);
		await new Promise((resolve) => setTimeout(resolve, CARD_GRACE_MS * 2));

		expect(isOpen('note')).toBe(true);
		expect(cardNote()).toBe('Main skill');
	});
});

describe('a card on hover', () => {
	it('goes from one support to the next at once', async () => {
		const column = await rowsInColumn();

		await userEvent.hover(nth(column, '.support-gem'));
		expect(await openCardTitle()).toBe('Brutality I');
		await userEvent.hover(nth(column, '.support-gem', 1));

		expect(nth(pinnedCard(), '.title-words').textContent).toBe('SupportGemOfAnotherVersion');
	});

	it('stays open while the pointer is on it, and closes 200 ms after it leaves', async () => {
		const column = await rowsInColumn();
		await userEvent.hover(nth(column, '.support-gem'));
		await openCardTitle();

		await userEvent.hover(nth(pinnedCard(), '.title-words'));
		await new Promise((resolve) => setTimeout(resolve, CARD_GRACE_MS * 2));
		expect(isOpen()).toBe(true);

		await userEvent.unhover(pinnedCard());
		const left = performance.now();
		await expect.poll(() => isOpen()).toBe(false);
		expect(performance.now() - left).toBeGreaterThanOrEqual(CARD_GRACE_MS - 20);
	});

	it('closes when the level moves, saying what it said while it fades out', async () => {
		openBuilds.open({ ...openedBuild('key'), kept: keptInTests(undefined, skillsAt) });
		openBuilds.showLevel(40);
		const column = await rowsInColumn();
		await userEvent.hover(nth(column, '.support-gem'));
		await openCardTitle();
		expect(nth(pinnedCard(), '.levels').textContent).toBe('New at level 40');

		openBuilds.showLevel(41);
		flushSync();

		expect(isOpen()).toBe(false);
		expect(nth(pinnedCard(), '.levels').textContent).toBe('New at level 40');
	});

	it('closes the card of a note too when the level moves', async () => {
		openBuilds.open({ ...openedBuild('key'), kept: keptInTests(undefined, skillsAt) });
		openBuilds.showLevel(40);
		const column = await rowsInColumn();
		await userEvent.hover(nth(column, '.note-mark'));
		await openCardTitle('note');

		openBuilds.showLevel(41);
		flushSync();

		expect(isOpen('note')).toBe(false);
	});

	it('leaves the end of the page with what draws it', async () => {
		const column = await rowsInColumn();
		await userEvent.hover(nth(column, '.support-gem'));
		await openCardTitle();
		expect(document.querySelectorAll('.pinned-card')).toHaveLength(2);

		if (mountedCardsOfRows !== undefined) void unmount(mountedCardsOfRows);
		mountedCardsOfRows = undefined;

		expect(document.querySelectorAll('.pinned-card')).toHaveLength(0);
	});

	it('closes at once on a scroll of the page', async () => {
		const column = await rowsInColumn();
		await userEvent.hover(nth(column, '.support-gem'));
		await openCardTitle();

		column.dispatchEvent(new Event('scroll'));
		flushSync();

		expect(isOpen()).toBe(false);
	});

	it('fades in and out in 120 ms, at once when the system asks for less motion', async () => {
		await rowsInColumn();
		expect(getComputedStyle(pinnedCard()).transitionDuration).toBe('0.12s, 0s');

		await commands.setMotion('reduce');

		expect(getComputedStyle(pinnedCard()).transitionDuration).toBe('0s');
	});
});

describe('the cards of the gems of the Skills tab', () => {
	it('show a gem by its badge, its mark or its name, just right of it, centred on it, opaque', async () => {
		// The tab drawn again for each, the pointer away from it, since the card of a mark lies over
		// the name beside it.
		for (const [selector, title] of [
			['.badge', 'Boneshatter'],
			['.head h2 span', 'Boneshatter'],
			['.supports .mark', 'Brutality I'],
			['.supports .name', 'Brutality I'],
			['.triggered .mark', 'Comet'],
			['.triggered .name', 'Comet']
		] as const) {
			await userEvent.hover(document.body, { position: { x: 1, y: 1 } });
			const carrier = nth(await skillsTab(), selector);
			await userEvent.hover(carrier);

			expect(await openCardTitle()).toBe(title);
			const card = pinnedCard().getBoundingClientRect();
			const box = carrier.getBoundingClientRect();
			expect(card.left, selector).toBeCloseTo(box.right + 12, 0);
			expect((card.top + card.bottom) / 2, selector).toBeCloseTo((box.top + box.bottom) / 2, 0);
			expect(headShade()).not.toContain('/');
		}
	});

	it('show a gem left of it when the window has no room on its right', async () => {
		const tab = await skillsTab(800);
		const rightmostBadge = [...tab.querySelectorAll<HTMLElement>('.badge')].sort(
			(first, second) => second.getBoundingClientRect().right - first.getBoundingClientRect().right
		)[0];
		if (rightmostBadge === undefined) throw new Error('no badge');

		await userEvent.hover(rightmostBadge);
		await openCardTitle();

		const box = rightmostBadge.getBoundingClientRect();
		const card = pinnedCard().getBoundingClientRect();
		expect(box.right + 12 + card.width, 'no room on its right').toBeGreaterThan(800 - 8);
		expect(card.right).toBeCloseTo(box.left - 12, 0);
	});
});

describe('the notes of the Skills tab', () => {
	it('mark the note of a gem after its name: a skill, a support, the skill a spirit gem triggers', async () => {
		const tab = await skillsTab();

		expect(
			[...tab.querySelectorAll('.note-mark')].map((mark) =>
				mark.previousElementSibling?.textContent.trim()
			)
		).toEqual(['Boneshatter', 'Brutality I', 'Comet']);
	});

	it('show the card of the note of a support just right of its mark, its skill as its place, opaque', async () => {
		const tab = await skillsTab();
		const mark = nth(tab, '.supports .note-mark');

		await userEvent.hover(mark);

		expect(await openCardTitle('note')).toBe('Boneshatter · Brutality I');
		expect(nth(pinnedCard('note'), '.place').textContent).toBe('Boneshatter · ');
		expect(cardNote()).toBe('Swap at 40');
		const card = pinnedCard('note').getBoundingClientRect();
		const box = mark.getBoundingClientRect();
		expect(card.left).toBeCloseTo(box.right + 8, 0);
		expect((card.top + card.bottom) / 2).toBeCloseTo((box.top + box.bottom) / 2, 0);
		expect(headShade('note')).not.toContain('/');
	});

	it('name the skill and the skill a spirit gem triggers alone in the card of their notes', async () => {
		const tab = await skillsTab();

		await userEvent.hover(nth(tab, '.head .note-mark'));
		expect(await openCardTitle('note')).toBe('Boneshatter');

		await userEvent.hover(document.body, { position: { x: 1, y: 1 } });
		await userEvent.hover(nth(tab, '.triggered .note-mark'));
		await expect.poll(() => nth(pinnedCard('note'), '.title-words').textContent).toBe('Comet');
		expect(pinnedCard('note').querySelector('.place')).toBeNull();
	});
});
