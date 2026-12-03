// The drawer of the inventory of the Overview in a real browser: in its bar, a thumbnail per hinted
// slot of the weapon set shown, laid out eight a row under the title and the switch of the set,
// the switch shared with the rest of the page; the drawing unrolled from the bar; and a file that
// names no gear.

import { flushSync } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import type { HintedItem, ShownCell, ShownInventory } from '#lib/core.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { keptInTests, openedBuild } from '#lib/page/opened-build.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import { shownWeaponSet } from '#lib/page/weapon-set.svelte.ts';
import '#lib/style/tokens.css';
import InventoryDrawer from './InventoryDrawer.svelte';

afterEach(async () => {
	await commands.setMotion('no-preference');
	unmountEveryComponent();
	await resetPageState();
	document.body.replaceChildren();
});

/** A cell of a slot holding an item, its hint there from the start, without a note. */
function cellHolding(slot: string, item: HintedItem, column = 0): ShownCell {
	return {
		cell: { slot, column, row: 0 },
		shown: {
			onSlot: { slot, item },
			note: undefined,
			isNew: false,
			held: { since: { kind: 'theStart' }, until: undefined }
		},
		others: []
	};
}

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

/** The drawer of a build of these cells and this count of hints, in a column of 330 pixels. */
async function drawerOf(cells: ShownCell[], hintCount = cells.length): Promise<HTMLElement> {
	await pageGameData.load();
	const target = document.createElement('div');
	target.style.width = '330px';
	document.body.append(target);
	const inventoryAt = (): ShownInventory => ({ cells });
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
		const sheet = drawer.querySelector('.sheet');
		const isUnrolled = (): boolean =>
			sheet !== null && getComputedStyle(sheet).clipPath === 'inset(0px)';
		expect(isUnrolled()).toBe(false);

		await userEvent.hover(page.getByRole('heading', { name: 'Inventory' }));
		expect(isUnrolled()).toBe(false);
		await expect.poll(isUnrolled, { timeout: 1000 }).toBe(true);
		expect(drawer.querySelector('[data-slot="Weapon1"] img')?.getAttribute('alt')).toBe(
			'Widowhail'
		);
		// The slot the drawing has no place for, under it.
		expect(drawer.querySelector('.unrolled li')?.textContent).toContain('Weapon3');

		await userEvent.unhover(page.getByRole('heading', { name: 'Inventory' }));
		expect(isUnrolled()).toBe(false);
	});

	it('unrolls the drawing at a tap on the bar of a touch screen, and rolls it back at a tap elsewhere', async () => {
		await commands.setMotion('reduce');
		const drawer = await drawerOf(CELLS);
		const sheet = drawer.querySelector('.sheet');
		const title = drawer.querySelector('h2');
		const isUnrolled = (): boolean =>
			sheet !== null && getComputedStyle(sheet).clipPath === 'inset(0px)';
		const press = (target: Element | null, pointerType: string): void => {
			target?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType }));
			flushSync();
		};

		press(title, 'mouse');
		expect(isUnrolled()).toBe(false);
		press(title, 'touch');
		expect(isUnrolled()).toBe(true);
		// A tap on the drawing unrolled keeps it: the card of a slot opens there (6f).
		press(drawer.querySelector('[data-slot="Weapon1"]'), 'touch');
		expect(isUnrolled()).toBe(true);
		press(document.body, 'touch');
		expect(isUnrolled()).toBe(false);
	});

	it('cuts the sheet of the drawing to the bar while closed, the bar taking all the room it takes', async () => {
		const drawer = await drawerOf(CELLS);
		const sheet = drawer.querySelector('.sheet')?.getBoundingClientRect();
		const bar = drawer.querySelector('.bar')?.getBoundingClientRect();
		const room = drawer.firstElementChild?.getBoundingClientRect();

		expect([room?.top, room?.bottom]).toEqual([bar?.top, bar?.bottom]);
		expect(sheet?.bottom).toBe(bar?.bottom);
		// The drawing of 288 pixels and its margin above the bar.
		expect((bar?.top ?? 0) - (sheet?.top ?? 0)).toBeGreaterThan(288);
	});

	it('says that a file names no gear, without the switch nor thumbnails', async () => {
		const drawer = await drawerOf([], 0);

		expect(drawer.querySelector('.no-gear')?.textContent).toBe('The file names no gear');
		expect([
			drawer.querySelector('[role="group"]'),
			drawer.querySelector('.bar .thumbnail'),
			drawer.querySelector('.unrolled')
		]).toEqual([null, null, null]);
	});
});
