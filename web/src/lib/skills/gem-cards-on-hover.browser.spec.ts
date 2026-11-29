// The cards of the gems on hover in a real browser, where they lie and when they close: in the
// right column of the Overview, above a support or left of the column for a skill; in the Skills
// tab, just right of the gem; open while the pointer is on them, closed 200 ms after it leaves,
// at once on a scroll.

import { flushSync, mount, unmount } from 'svelte';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { loadCore, type ShownSkills, type ShownSupport } from '#lib/core.ts';
import { CARD_GRACE_MS } from '#lib/cards/card-on-hover.svelte.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { keptInTests } from '#lib/page/opened-build.test-helper.ts';
import '#lib/style/base.css';
import '#lib/style/tokens.css';
import SkillRows from './SkillRows.svelte';
import SkillsTab from './SkillsTab.svelte';

const BONESHATTER_ID = 'Metadata/Items/Gems/SkillGemBoneshatter';
const BRUTALITY_ID = 'Metadata/Items/Gems/SupportGemBrutality';
const CAST_ON_CRITICAL_ID = 'Metadata/Items/Gems/SkillGemCastOnCritical';
const COMET_ID = 'Metadata/Items/Gems/SkillGemComet';
const UNKNOWN_SUPPORT_ID = 'Metadata/Items/Gems/SupportGemOfAnotherVersion';
const EVERY_LEVEL = { first: 1, last: 100 };
const WINDOW = { width: 1280, height: 800 };

let mounted: ReturnType<typeof mount> | undefined;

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
	document.body.replaceChildren();
}

afterEach(async () => {
	await commands.setMotion('no-preference');
	await userEvent.unhover(document.body);
	unmountAll();
});

const support = (id: string): ShownSupport => ({
	id,
	levels: EVERY_LEVEL,
	note: undefined,
	isNew: false
});

/** Boneshatter with Brutality and a support of another version, then Cast on Critical with Comet. */
function skillsAt(): ShownSkills {
	const skill = (id: string, supports: ShownSupport[]) => ({
		id,
		levels: EVERY_LEVEL,
		note: undefined,
		isNew: false,
		supports
	});
	return {
		skills: [
			skill(BONESHATTER_ID, [support(BRUTALITY_ID), support(UNKNOWN_SUPPORT_ID)]),
			skill(CAST_ON_CRITICAL_ID, [support(COMET_ID), support(BRUTALITY_ID)])
		]
	};
}

/** A column of 330 pixels at the right of the window, its rows of the skills at level 40. */
async function rowsInColumn(): Promise<HTMLElement> {
	await page.viewport(WINDOW.width, WINDOW.height);
	const column = document.createElement('aside');
	Object.assign(column.style, {
		position: 'fixed',
		top: '120px',
		right: '0',
		width: '330px',
		height: '600px',
		padding: '12px 12px 12px 14px',
		boxSizing: 'border-box'
	});
	document.body.append(column);
	mounted = mount(SkillRows, {
		target: column,
		props: {
			build: { kept: keptInTests(undefined, skillsAt) },
			level: 40,
			litGem: undefined,
			column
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

/** The card of the page, open or not. */
const pinnedCard = (): HTMLElement => nth(document, '.pinned-card');

/** The title of the card once open. */
async function openCardTitle(): Promise<string> {
	await expect.poll(() => pinnedCard().classList.contains('is-open')).toBe(true);
	return nth(pinnedCard(), '.title-words').textContent;
}

/** The shade of the head of the card: opaque, or see-through as `color(… / 0.9)`. */
const headShade = () => getComputedStyle(nth(pinnedCard(), '.head')).backgroundColor;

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
		expect(pinnedCard().classList.contains('is-open')).toBe(true);

		await userEvent.unhover(pinnedCard());
		const left = performance.now();
		await expect.poll(() => pinnedCard().classList.contains('is-open')).toBe(false);
		expect(performance.now() - left).toBeGreaterThanOrEqual(CARD_GRACE_MS - 20);
	});

	it('closes at once on a scroll of the page', async () => {
		const column = await rowsInColumn();
		await userEvent.hover(nth(column, '.support-gem'));
		await openCardTitle();

		column.dispatchEvent(new Event('scroll'));
		flushSync();

		expect(pinnedCard().classList.contains('is-open')).toBe(false);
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
