// The hint chosen in the Inventory tab, in a real browser: a click on a slot or a tile shows its
// hint in the box; the slot shown has its edge in the accent, which flashes once when it is
// chosen, never when it is drawn again; the tile shown is marked instead.

import { afterEach, describe, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import '#lib/style/base.css';
import '#lib/style/tokens.css';
import { tokenColour } from '#lib/style/token-colour.test-helper.ts';
import { BOW, NEW_BELT, partOf, tabOf, UPCOMING } from './inventory-tab.test-helper.ts';
import { cellHolding } from './shown-cells.test-helper.ts';

afterEach(async () => {
	unmountEveryComponent();
	document.body.replaceChildren();
	await resetPageState();
});

const GLOVES = cellHolding('Gloves1', { kind: 'named', name: 'Any gloves' });

/** The name of the item in the box. */
const boxName = (tab: HTMLElement): string | undefined =>
	tab.querySelector('.hint-box .name')?.textContent.trim();

/** The slots of the drawing and the tiles marked as shown, by their slot or their name. */
function shownOf(tab: HTMLElement): string[] {
	return [...tab.querySelectorAll(':is(.slot, .tile)[aria-pressed="true"]')].map(
		(shown) =>
			shown.getAttribute('data-slot') ?? shown.querySelector('.name')?.textContent.trim() ?? ''
	);
}

describe('the hint chosen in the Inventory tab', () => {
	it('is the hint new at the level at first, its slot edged in the accent without a flash', async () => {
		await commands.setMotion('reduce');
		const tab = await tabOf([BOW, NEW_BELT]);
		const belt = partOf(tab, '[data-slot="Belt1"]');
		expect([boxName(tab), shownOf(tab), belt.classList.contains('is-flashing')]).toEqual([
			'Headhunter',
			['Belt1'],
			false
		]);
		expect(getComputedStyle(belt).boxShadow).toContain(tokenColour('--accent'));
	});

	it('is the slot clicked, whose edge flashes once', async () => {
		const tab = await tabOf([BOW, NEW_BELT, GLOVES]);
		const gloves = partOf(tab, '[data-slot="Gloves1"]');
		await userEvent.click(gloves);
		expect([boxName(tab), shownOf(tab), gloves.classList.contains('is-flashing')]).toEqual([
			'Any gloves',
			['Gloves1'],
			true
		]);
		await expect.poll(() => gloves.classList.contains('is-flashing')).toBe(false);
	});

	it('never flashes again when its slot is drawn again for the weapon set', async () => {
		const tab = await tabOf([BOW, NEW_BELT]);
		await userEvent.click(partOf(tab, '[data-slot="Weapon1"]'));
		await expect
			.poll(() => partOf(tab, '[data-slot="Weapon1"]').classList.contains('is-flashing'))
			.toBe(false);
		await page.getByRole('button', { name: 'Set II', exact: true }).click();
		expect(boxName(tab)).toBe('Headhunter');
		await page.getByRole('button', { name: 'Set I', exact: true }).click();
		const bow = partOf(tab, '[data-slot="Weapon1"]');
		expect([boxName(tab), bow.classList.contains('is-flashing')]).toEqual(['Widowhail', false]);
	});

	it('is the tile clicked, marked, no slot edged', async () => {
		const tab = await tabOf([BOW, NEW_BELT], { upcoming: UPCOMING });
		const [, manaFlask] = tab.querySelectorAll<HTMLElement>('.tile');
		if (manaFlask === undefined) {
			throw new Error('no second tile');
		}
		await userEvent.click(manaFlask);
		expect([boxName(tab), shownOf(tab)]).toEqual(['Ultimate Mana Flask', ['Ultimate Mana Flask']]);
	});

	it('is chosen by a slot with a hint only', async () => {
		const tab = await tabOf([BOW]);
		expect([
			partOf(tab, '[data-slot="Weapon1"]').tagName,
			partOf(tab, '[data-slot="Gloves1"]').tagName
		]).toEqual(['BUTTON', 'DIV']);
	});
});
