// The drawer of the inventory of the Overview in a real browser: in its bar, a thumbnail per hinted
// slot of the weapon set shown, laid out eight a row under the title and the switch of the set,
// the switch shared with the rest of the page; the drawing unrolled from the bar; and a file that
// names no gear.

import { flushSync } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import type { CharmsOfTheGame, ShownCell, ShownInventory } from '#lib/core.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { keptInTests, openedBuild } from '#lib/page/opened-build.test-helper.ts';
import { hearClick, hearKey } from '#lib/page/page-events.ts';
import { popup } from '#lib/page/popup.svelte.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import { shownWeaponSet } from '#lib/page/weapon-set.svelte.ts';
import '#lib/style/tokens.css';
import { cellHolding } from './shown-cells.test-helper.ts';
import InventoryDrawer from './InventoryDrawer.svelte';

afterEach(async () => {
	unmountEveryComponent();
	await resetPageState();
	document.body.replaceChildren();
});

/**
 * The cells of a build at every level: Widowhail in the weapon of set I, a free text in that of
 * set II, a unique of another version on the helmet, a slot the game doesn't have, and the three
 * charms.
 */
const CELLS: ShownCell[] = [
	cellHolding('Weapon1', { kind: 'unique', name: 'Widowhail' }),
	cellHolding('Weapon2', { kind: 'named', name: 'Any bow' }),
	cellHolding('Helm1', { kind: 'unique', name: 'Crown of 0.6' }),
	cellHolding('Weapon3', { kind: 'unnamed' }),
	...[0, 1, 2].map((column) =>
		cellHolding('Charm1', { kind: 'named', name: 'Thawing Charm' }, column)
	)
];

/** What the core gives of the inventory at a level, the charms of the game data given. */
type InventoryAt = (level: number, charms: CharmsOfTheGame) => ShownInventory;

/**
 * The drawer of a build of these cells at every level, or of the cells the core gives, and of
 * this count of hints, in a column of 330 pixels, the game data of the page loaded.
 */
async function drawerOf(cells: ShownCell[] | InventoryAt, hintCount = 1): Promise<HTMLElement> {
	await pageGameData.load();
	const target = document.createElement('div');
	target.style.width = '330px';
	document.body.append(target);
	const inventoryAt: InventoryAt = Array.isArray(cells) ? () => ({ cells }) : cells;
	const build = openedBuild('key');
	mountForTest(InventoryDrawer, {
		target,
		props: {
			build: {
				totals: { ...build.totals, hints: hintCount },
				kept: keptInTests(undefined, undefined, inventoryAt)
			},
			level: 1
		}
	});
	flushSync();
	return target;
}

/**
 * Whether the drawing is unrolled: its sheet shown whole, and the drawing risen from behind the
 * bar into it. Read once the motion is over, or with less motion.
 */
function isUnrolled(drawer: HTMLElement): boolean {
	const [sheet, unrolled] = [drawer.querySelector('.sheet'), drawer.querySelector('.unrolled')];
	return (
		sheet !== null &&
		unrolled !== null &&
		getComputedStyle(sheet).clipPath === 'inset(0px)' &&
		getComputedStyle(unrolled).transform === 'none'
	);
}

/** What each thumbnail shows: an image by its text, a mark by its kind. */
function thumbnails(drawer: HTMLElement): string[] {
	return [...drawer.querySelectorAll('.bar .thumbnail')].map((thumbnail) => {
		const image = thumbnail.querySelector('img');
		if (image !== null) {
			return image.alt;
		}
		return thumbnail.querySelector('.warning-mark') === null ? 'grey note' : '?';
	});
}

describe('the bar of the drawer of the inventory', () => {
	it('shows a thumbnail per hinted slot of the weapon set shown, in the order of the core', async () => {
		const drawer = await drawerOf(CELLS);

		expect(thumbnails(drawer)).toEqual([
			'Widowhail',
			'?',
			'grey note',
			'Thawing Charm',
			'Thawing Charm',
			'Thawing Charm'
		]);
		await userEvent.click(page.getByRole('button', { name: 'Set II' }));
		expect(thumbnails(drawer)).toEqual([
			'grey note',
			'?',
			'grey note',
			'Thawing Charm',
			'Thawing Charm',
			'Thawing Charm'
		]);
	});

	it('switches the weapon set of the whole page, the set shown pressed', async () => {
		await drawerOf(CELLS);
		const [first, second] = [
			page.getByRole('button', { name: 'Set I', exact: true }),
			page.getByRole('button', { name: 'Set II' })
		];
		await expect.element(first).toHaveAttribute('aria-pressed', 'true');

		await userEvent.click(second);
		expect(shownWeaponSet.current).toBe(2);
		await expect.element(first).toHaveAttribute('aria-pressed', 'false');
		await expect.element(second).toHaveAttribute('aria-pressed', 'true');
		await expect.element(page.getByRole('group', { name: 'Weapon set' })).toBeVisible();
	});

	it('fades the colour of the set in once it changes, never as it is first drawn, at once with less motion', async () => {
		const drawer = await drawerOf(CELLS);
		const fades = (): number =>
			drawer.querySelector('[aria-pressed="true"]')?.getAnimations().length ?? 0;
		expect(fades()).toBe(0);

		await userEvent.click(page.getByRole('button', { name: 'Set II' }));
		expect(fades()).toBe(1);

		await commands.setMotion('reduce');
		await userEvent.click(page.getByRole('button', { name: 'Set I', exact: true }));
		expect(fades()).toBe(0);
	});

	it('lays the thumbnails eight a row from the edge of the drawing to that of the switch, the rows as far apart', async () => {
		const tenCells = Array.from({ length: 10 }, (_, column) =>
			cellHolding('Charm1', { kind: 'named', name: 'Thawing Charm' }, column)
		);
		const drawer = await drawerOf(tenCells);
		const boxes = [...drawer.querySelectorAll('.bar .thumbnail')].map((thumbnail) =>
			thumbnail.getBoundingClientRect()
		);
		const switchBox = drawer.querySelector('[role="group"]')?.getBoundingClientRect();
		const drawerLeft = drawer.getBoundingClientRect().left;
		const [first, second, eighth, ninth] = [boxes[0], boxes[1], boxes[7], boxes[8]];

		expect(boxes.map(({ width, height }) => [width, height])).toEqual(
			Array.from({ length: 10 }, () => [32, 32])
		);
		// The drawing starts 5 pixels right of the padding of the column, 14 pixels.
		expect(first?.left).toBe(drawerLeft + 19);
		// Within a pixel: the gap between two thumbnails is a fraction of one.
		expect(eighth?.right).toBeCloseTo(switchBox?.right ?? 0, 0);
		expect([eighth?.top, ninth?.left]).toEqual([first?.top, first?.left]);
		const gap = (second?.left ?? 0) - (first?.right ?? 0);
		expect((ninth?.top ?? 0) - (first?.bottom ?? 0)).toBeCloseTo(gap, 5);
	});

	it('unrolls the drawing once the pointer has stayed 200 ms on the bar, and rolls it back at once', async () => {
		await commands.setMotion('reduce');
		const drawer = await drawerOf(CELLS);
		expect(isUnrolled(drawer)).toBe(false);

		// Timed from before the hover: the 200 ms start when the pointer comes, during the call,
		// whose round trip to the browser may take most of them.
		const hovered = performance.now();
		await userEvent.hover(page.getByRole('heading', { name: 'Inventory' }));
		await expect.poll(() => isUnrolled(drawer), { timeout: 1000 }).toBe(true);
		expect(performance.now() - hovered).toBeGreaterThanOrEqual(180);
		expect(drawer.querySelector('[data-slot="Weapon1"] img')?.getAttribute('alt')).toBe(
			'Widowhail'
		);
		// The slot the drawing has no place for, under it.
		expect(drawer.querySelector('.unrolled li')?.textContent).toContain('Weapon3');

		await userEvent.unhover(page.getByRole('heading', { name: 'Inventory' }));
		expect(isUnrolled(drawer)).toBe(false);
	});

	it('unrolls the drawing at a tap on the bar of a touch screen, and rolls it back at a click or a tap elsewhere, or Esc', async () => {
		await commands.setMotion('reduce');
		document.addEventListener('click', hearClick);
		document.addEventListener('keydown', hearKey);
		try {
			const drawer = await drawerOf(CELLS);
			const title = drawer.querySelector('h2');
			/** A press of a finger or of a mouse, then its click, as the browser sends them. */
			const press = (target: Element | null, pointerType: 'touch' | 'mouse'): void => {
				target?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType }));
				target?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
				flushSync();
			};

			press(title, 'mouse');
			expect(isUnrolled(drawer)).toBe(false);
			press(title, 'touch');
			expect(isUnrolled(drawer)).toBe(true);
			// A tap on the drawing unrolled keeps it: the card of a slot opens there (6f).
			press(drawer.querySelector('[data-slot="Weapon1"]'), 'touch');
			expect(isUnrolled(drawer)).toBe(true);
			press(document.body, 'touch');
			expect(isUnrolled(drawer)).toBe(false);

			// A laptop with a touch screen: a tap on the bar, then a click of its touchpad elsewhere.
			press(title, 'touch');
			press(document.body, 'mouse');
			expect(isUnrolled(drawer)).toBe(false);

			press(title, 'touch');
			await userEvent.keyboard('{Escape}');
			expect(isUnrolled(drawer)).toBe(false);

			// Another window opened over the page takes its place.
			press(title, 'touch');
			popup.open('level-changes');
			flushSync();
			expect(isUnrolled(drawer)).toBe(false);
		} finally {
			document.removeEventListener('click', hearClick);
			document.removeEventListener('keydown', hearKey);
		}
	});

	it('cuts the sheet of the drawing to the bar while closed, the bar taking all the room it takes', async () => {
		await commands.setMotion('reduce');
		const drawer = await drawerOf(CELLS);
		const sheet = drawer.querySelector<HTMLElement>('.sheet');
		// The bar low on the page, at the bottom of the window: the room above it in the window.
		drawer.style.marginTop = '480px';
		drawer.querySelector('.bar')?.scrollIntoView({ block: 'end' });
		const bar = drawer.querySelector('.bar')?.getBoundingClientRect();
		const room = drawer.firstElementChild?.getBoundingClientRect();
		const sheetBox = sheet?.getBoundingClientRect();
		/** Whether the pointer reaches the sheet just above the bar, where the clip cuts it. */
		const reachesTheSheetAboveTheBar = (): boolean =>
			sheet?.contains(document.elementFromPoint((bar?.left ?? 0) + 40, (bar?.top ?? 0) - 10)) ===
			true;

		expect([room?.top, room?.bottom]).toEqual([bar?.top, bar?.bottom]);
		expect(sheetBox?.bottom).toBe(bar?.bottom);
		// The drawing of 288 pixels and its margin above the bar.
		expect((bar?.top ?? 0) - (sheetBox?.top ?? 0)).toBeGreaterThan(288);
		// Measured in whole pixels, rounded.
		const barHeightPixels = Number.parseFloat(
			sheet ? getComputedStyle(sheet).getPropertyValue('--bar-height') : ''
		);
		expect(Math.abs(barHeightPixels - (bar?.height ?? 0))).toBeLessThanOrEqual(0.5);
		expect(reachesTheSheetAboveTheBar()).toBe(false);

		// Unrolled as a tap does, which leaves the page where it is: a hover scrolls the bar to the
		// top of the window, the drawing above it out of the window.
		popup.open('inventory-drawer');
		flushSync();
		expect(reachesTheSheetAboveTheBar()).toBe(true);
	});

	it('gives the core the charms of the game data, which draw a charm of Trinket1 in its box', async () => {
		// The core places a charm of `Trinket1` in `Charm1` when the charms it is given name it.
		const inventoryAt: InventoryAt = (_level, charms) => ({
			cells: [
				charms.bases.includes('Thawing Charm')
					? cellHolding('Charm1', { kind: 'named', name: 'Thawing Charm' })
					: cellHolding('Trinket1', { kind: 'named', name: 'Thawing Charm' }, 2)
			]
		});
		const drawer = await drawerOf(inventoryAt);

		expect([
			drawer.querySelector('[data-slot="Charm1"] img')?.getAttribute('alt'),
			drawer.querySelector('.unrolled li')
		]).toEqual(['Thawing Charm', null]);
	});

	it('says that a file names no gear, without the switch nor thumbnails', async () => {
		const drawer = await drawerOf([], 0);

		expect(drawer.querySelector('.no-gear')?.textContent).toBe('The file names no gear');
		expect([
			drawer.querySelector('[role="group"]'),
			drawer.querySelector('.bar .thumbnail'),
			drawer.querySelector('.unrolled')
		]).toEqual([null, null, null]);
		// A tap opens nothing, and leaves a window open over the page as it is.
		popup.open('level-changes');
		drawer
			.querySelector('h2')
			?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }));
		expect(popup.openName).toBe('level-changes');
	});
});
