// The hint chosen in the Inventory tab, in a real browser: a click on a slot or a tile shows its
// hint in the box; the slot shown has its edge in the accent, which flashes once when it is
// chosen, never when it is drawn again; the tile shown is marked instead.

import { flushSync } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import BuildTabPanel from '#lib/build/BuildTabPanel.svelte';
import type { ReadBuild } from '#lib/core.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { shownTab } from '#lib/page/build-tab.svelte.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { openBuilds } from '#lib/page/open-builds.svelte.ts';
import { keptInTests, openedBuild } from '#lib/page/opened-build.test-helper.ts';
import { chosenHint } from '#lib/page/chosen-hint.svelte.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import '#lib/style/base.css';
import '#lib/style/tokens.css';
import { tokenColour } from '#lib/style/token-colour.test-helper.ts';
import {
	BOW,
	NEW_BELT,
	partOf,
	tabOf,
	UNKNOWN_SLOT,
	UPCOMING,
	upcomingAt
} from './inventory-tab.test-helper.ts';
import { cellHolding } from './shown-cells.test-helper.ts';
import { tabLevel } from './tab-level.test-helper.svelte.ts';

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

	it('is the line of a slot the drawing has no place for, its thumbnail edged and flashing once', async () => {
		const tab = await tabOf([BOW, NEW_BELT, UNKNOWN_SLOT]);
		const line = partOf(tab, '.unplaced button');
		await userEvent.click(line);
		const thumbnail = partOf(line, '.thumbnail');
		expect([
			boxName(tab),
			shownOf(tab),
			line.getAttribute('aria-pressed'),
			thumbnail.classList.contains('is-flashing')
		]).toEqual(['A lucky coin', [], 'true', true]);
		await expect.poll(() => thumbnail.classList.contains('is-flashing')).toBe(false);
		expect(getComputedStyle(thumbnail).boxShadow).toContain(tokenColour('--accent'));
	});

	it('never flashes again when the tab is left during the flash and shown again', async () => {
		const cells = [BOW, NEW_BELT, GLOVES];
		await userEvent.click(partOf(await tabOf(cells), '[data-slot="Gloves1"]'));
		unmountEveryComponent();
		document.body.replaceChildren();
		const tab = await tabOf(cells);
		expect([
			boxName(tab),
			partOf(tab, '[data-slot="Gloves1"]').classList.contains('is-flashing'),
			chosenHint.isJustChosen
		]).toEqual(['Any gloves', false, false]);
	});

	it('never flashes again when another build is shown during the flash and its own shown again', async () => {
		await pageGameData.load();
		const buildOf = (contentKey: string): ReadBuild => ({
			...openedBuild(contentKey),
			kept: keptInTests({ inventoryAt: () => ({ cells: [BOW, NEW_BELT, GLOVES] }) })
		});
		openBuilds.openAll([buildOf('first'), buildOf('second')]);
		shownTab.show('inventory');
		mountForTest(BuildTabPanel, {
			target: document.body,
			props: {
				id: 'panel',
				get build() {
					return openBuilds.current ?? buildOf('none');
				}
			}
		});
		flushSync();
		const glovesShown = () => partOf(document.body, '[data-slot="Gloves1"]');
		openBuilds.show('second');
		flushSync();
		await userEvent.click(glovesShown());
		await expect.poll(() => glovesShown().classList.contains('is-flashing')).toBe(false);
		openBuilds.show('first');
		flushSync();
		await userEvent.click(partOf(document.body, '[data-slot="Belt1"]'));
		// Shown again during the flash of the belt chosen in the first build.
		openBuilds.show('second');
		flushSync();
		expect([boxName(document.body), glovesShown().classList.contains('is-flashing')]).toEqual([
			'Any gloves',
			false
		]);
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

	it('never flashes the slot of a tile chosen when the level brings its hint', async () => {
		const tab = await tabOf((level) => (level < 85 ? [BOW] : [BOW, NEW_BELT]), {
			upcoming: (level) => (level < 85 ? [upcomingAt(85, NEW_BELT)] : [])
		});
		await userEvent.click(partOf(tab, '.tile'));
		tabLevel.current = 85;
		flushSync();
		const belt = partOf(tab, '[data-slot="Belt1"]');
		expect([boxName(tab), shownOf(tab), belt.classList.contains('is-flashing')]).toEqual([
			'Headhunter',
			['Belt1'],
			false
		]);
		expect(chosenHint.isJustChosen).toBe(false);
	});

	it('never flashes the slot shown at first when no slot draws the hint of a line of the changes', async () => {
		const tab = await tabOf([BOW, NEW_BELT]);
		chosenHint.choose({ kind: 'change', hint: { slot: 'Helm1', item: { kind: 'unnamed' } } });
		flushSync();
		expect([
			shownOf(tab),
			partOf(tab, '[data-slot="Belt1"]').classList.contains('is-flashing'),
			chosenHint.isJustChosen
		]).toEqual([['Belt1'], false, false]);
	});

	it('tells apart two hints upcoming on one cell at one level', async () => {
		const tab = await tabOf([BOW], {
			upcoming: [
				upcomingAt(70, cellHolding('Ring1', { kind: 'named', name: 'Iron Ring' })),
				upcomingAt(70, cellHolding('Ring1', { kind: 'unique', name: 'Ventor’s Gamble' }))
			]
		});
		const [, second] = tab.querySelectorAll<HTMLElement>('.tile');
		if (second === undefined) {
			throw new Error('no second tile');
		}
		await userEvent.click(second);
		expect([boxName(tab), shownOf(tab)]).toEqual(['Ventor’s Gamble', ['Ventor’s Gamble']]);
	});

	it('says the item and the slot of a slot that chooses its hint', async () => {
		await tabOf([BOW, cellHolding('Ring1', { kind: 'named', name: 'Any ring' })]);
		await expect
			.element(page.getByRole('button', { name: 'Any ring, Ring · left' }))
			.toHaveAttribute('data-slot', 'Ring1');
		await expect
			.element(page.getByRole('button', { name: 'Widowhail, Weapon · Set I' }))
			.toBeVisible();
	});

	it('is chosen by a slot with a hint only', async () => {
		const tab = await tabOf([BOW]);
		expect([
			partOf(tab, '[data-slot="Weapon1"]').tagName,
			partOf(tab, '[data-slot="Gloves1"]').tagName
		]).toEqual(['BUTTON', 'DIV']);
	});
});
