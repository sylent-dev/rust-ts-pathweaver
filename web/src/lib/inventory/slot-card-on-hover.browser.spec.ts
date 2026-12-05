// The card of a hinted slot on hover in the drawer of the Overview, in a real browser: on a slot of
// the drawing, a thumbnail of the bar and a line of the list, left of the column and centred on what
// carries it; closed once the pointer has left, or after a tap once the drawer rolls back.

import { flushSync } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { CARD_GRACE_MS } from '#lib/cards/card-on-hover.svelte.ts';
import type { ShownCell } from '#lib/core.ts';
import { unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { openBuilds } from '#lib/page/open-builds.svelte.ts';
import { keptInTests, openedBuild } from '#lib/page/opened-build.test-helper.ts';
import { hearClick } from '#lib/page/page-events.ts';
import { popup } from '#lib/page/popup.svelte.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import { shownWeaponSet } from '#lib/page/weapon-set.svelte.ts';
import '#lib/style/base.css';
import '#lib/style/tokens.css';
import { drawerOf, isUnrolled } from './inventory-drawer.test-helper.ts';
import { cellHolding } from './shown-cells.test-helper.ts';

afterEach(async () => {
	unmountEveryComponent();
	await resetPageState();
	document.body.replaceChildren();
});

/** Widowhail in the weapon of set I, and a slot the game doesn't have, in the list. */
const CELLS: ShownCell[] = [
	cellHolding('Weapon1', { kind: 'unique', name: 'Widowhail' }),
	cellHolding('Weapon3', { kind: 'unnamed' })
];

/**
 * The drawer of these cells in a window of 960 pixels, its column 400 pixels from the left of the
 * window, the room of its drawing above it.
 */
async function drawerWithRoomOnItsLeft(
	cells: Parameters<typeof drawerOf>[0] = CELLS
): Promise<HTMLElement> {
	await page.viewport(960, 900);
	const drawer = await drawerOf(cells);
	drawer.style.margin = '480px 0 0 400px';
	return drawer;
}

/** The title of the card of a slot open on the page, none when it is closed. */
function openCardTitle(): string | undefined {
	return document.querySelector('.pinned-card.is-open .title-words')?.textContent.trim();
}

/** Unrolls the drawing of a drawer by a hover of its bar. */
async function unroll(drawer: HTMLElement): Promise<void> {
	await userEvent.hover(page.getByRole('heading', { name: 'Inventory' }));
	await expect.poll(() => isUnrolled(drawer), { timeout: 1000 }).toBe(true);
}

describe('the card of a hinted slot', () => {
	it('opens on hover of a slot of the drawing, left of the column and centred on the slot, and closes once the pointer has left', async () => {
		await commands.setMotion('reduce');
		const drawer = await drawerWithRoomOnItsLeft();
		await unroll(drawer);
		const slot = drawer.querySelector<HTMLElement>('[data-slot="Weapon1"]');
		if (slot === null) throw new Error('no slot');

		await userEvent.hover(slot);
		expect(openCardTitle()).toBe('Widowhail');
		const card = document.querySelector('.pinned-card.is-open')?.getBoundingClientRect();
		const [column, slotBox] = [drawer.getBoundingClientRect(), slot.getBoundingClientRect()];
		// 8 pixels left of the column, centred on the slot, inside the window.
		expect(card?.right).toBe(column.left - 8);
		const middle = (slotBox.top + slotBox.bottom) / 2;
		const centred = Math.max(
			8,
			Math.min(innerHeight - (card?.height ?? 0) - 8, middle - (card?.height ?? 0) / 2)
		);
		expect(card?.top).toBeCloseTo(centred, 0);

		await userEvent.unhover(slot);
		await expect.poll(openCardTitle, { timeout: CARD_GRACE_MS * 5 }).toBeUndefined();
	});

	it('opens on hover of a thumbnail of the bar and of a line of the list under the drawing', async () => {
		await commands.setMotion('reduce');
		const drawer = await drawerWithRoomOnItsLeft();

		await userEvent.hover(drawer.querySelector<HTMLElement>('.bar .thumbnail') ?? drawer);
		expect(openCardTitle()).toBe('Widowhail');
		await unroll(drawer);
		await userEvent.hover(drawer.querySelector<HTMLElement>('.unrolled li') ?? drawer);
		expect(openCardTitle()).toBe('A hint without text');
	});

	it('closes at once when the level moves or the weapon set changes under the pointer, saying what it said while it fades out', async () => {
		await commands.setMotion('reduce');
		openBuilds.open({ ...openedBuild('key'), kept: keptInTests() });
		openBuilds.showLevel(40);
		// Widowhail new at level 40, then held from it.
		const widowhail = cellHolding('Weapon1', { kind: 'unique', name: 'Widowhail' });
		const drawer = await drawerWithRoomOnItsLeft((level) => {
			const since =
				level === 40 ? { kind: 'comesAtLevel' as const } : { kind: 'level' as const, level: 40 };
			return {
				cells: [{ ...widowhail, shown: { ...widowhail.shown, held: { since, until: undefined } } }]
			};
		});
		await unroll(drawer);
		const slot = drawer.querySelector<HTMLElement>('[data-slot="Weapon1"]') ?? drawer;
		/** The line of the slot and the levels of the card, open or fading out. */
		const slotAndLevels = (): string | undefined =>
			document.querySelector('.pinned-card .slot-and-levels')?.textContent;

		await userEvent.hover(slot);
		expect([openCardTitle(), slotAndLevels()]).toEqual(['Widowhail', 'Weapon · New at level 40']);
		openBuilds.showLevel(41);
		flushSync();
		expect([openCardTitle(), slotAndLevels()]).toEqual([undefined, 'Weapon · New at level 40']);

		// The thumbnail of the bar, which stays where it is as the pointer moves onto it.
		await userEvent.hover(drawer.querySelector<HTMLElement>('.bar .thumbnail') ?? drawer);
		expect(openCardTitle()).toBe('Widowhail');
		shownWeaponSet.show(2);
		flushSync();
		expect(openCardTitle()).toBeUndefined();
	});

	it('stays open when another window opens or closes over the page', async () => {
		await commands.setMotion('reduce');
		const drawer = await drawerWithRoomOnItsLeft();
		popup.open('level-changes');
		flushSync();
		await userEvent.hover(drawer.querySelector<HTMLElement>('.bar .thumbnail') ?? drawer);
		popup.close();
		flushSync();
		expect(openCardTitle()).toBe('Widowhail');
	});

	it('stays open after a tap on a slot until the drawer rolls back at a tap elsewhere', async () => {
		await commands.setMotion('reduce');
		document.addEventListener('click', hearClick);
		try {
			const drawer = await drawerWithRoomOnItsLeft();
			// The mouse of the tests parked far from the drawer, which the test before left over it:
			// the drawing unrolled under it would take the card from the finger.
			const parking = document.createElement('div');
			parking.style.cssText = 'position: fixed; left: 0; top: 0; width: 8px; height: 8px';
			document.body.append(parking);
			await userEvent.hover(parking);
			const slot = drawer.querySelector('[data-slot="Weapon1"]');
			/** A tap of a finger, as the browser sends it: the pointer comes, presses, lifts and leaves. */
			const tap = (target: Element | null): void => {
				for (const kind of ['pointerenter', 'pointerdown', 'pointerup', 'pointerleave']) {
					target?.dispatchEvent(
						new PointerEvent(kind, {
							bubbles: kind !== 'pointerenter' && kind !== 'pointerleave',
							pointerType: 'touch'
						})
					);
				}
				target?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
				flushSync();
			};

			tap(slot);
			await new Promise((resolve) => setTimeout(resolve, CARD_GRACE_MS * 2));
			expect([popup.isOpen('inventory-drawer'), openCardTitle()]).toEqual([true, 'Widowhail']);

			tap(document.body);
			expect([popup.isOpen('inventory-drawer'), openCardTitle()]).toEqual([false, undefined]);
		} finally {
			document.removeEventListener('click', hearClick);
		}
	});
});
