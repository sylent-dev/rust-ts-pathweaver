// The button without a box (.ghost-button, base.css), in a real browser: the buttons of the bar of
// the tree, the cross of the stats, the cross of the search and the set not shown on the switch of
// the weapon set, drawn alike, at rest and on hover, each with its own corners; the set shown in
// the bar, in its colour.

import { afterEach, describe, expect, it } from 'vitest';
import { commands, userEvent } from 'vitest/browser';
import WeaponSetSwitch from '#lib/inventory/WeaponSetSwitch.svelte';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import PassiveStatsPanel from '#lib/tree/PassiveStatsPanel.svelte';
import TreeControls from '#lib/tree/TreeControls.svelte';
import TreeSearchField from '#lib/tree/TreeSearchField.svelte';
import { backgroundOf, looksOf, tokenColour } from './token-colour.test-helper.ts';
import './tokens.css';
import './base.css';

afterEach(async () => {
	await userEvent.unhover(document.body);
	unmountEveryComponent();
	await resetPageState();
	document.body.replaceChildren();
});

/** Mounts the components whose buttons have no box, each in a place of its own. */
function mountTheButtonsWithoutABox(): void {
	const newPlace = (): HTMLElement => {
		const place = document.createElement('div');
		place.style.cssText = 'position: relative; height: 120px;';
		document.body.append(place);
		return place;
	};
	mountForTest(TreeControls, {
		target: newPlace(),
		props: {
			pointsSpent: { shared: 0, firstSet: 0, secondSet: 0, ascendancy: 0, ascendancyPoints: 8 },
			onzoomout: () => undefined,
			onzoomin: () => undefined,
			onfit: () => undefined
		}
	});
	mountForTest(PassiveStatsPanel, {
		target: newPlace(),
		props: {
			stats: { passiveCount: 0, lines: [] },
			linesBefore: undefined,
			level: 1,
			weaponSet: 1
		}
	});
	mountForTest(TreeSearchField, {
		target: newPlace(),
		props: { counts: { inTheBuild: 0, inTheTree: 1 } }
	});
	mountForTest(WeaponSetSwitch, { target: newPlace() });
}

/** The button of the page with this name. */
function buttonNamed(name: string): HTMLButtonElement {
	const button = [...document.querySelectorAll('button')].find(
		(candidate) =>
			(candidate.getAttribute('aria-label') ?? candidate.textContent.trim()) === name &&
			candidate.getAttribute('aria-pressed') !== 'true'
	);
	if (button === undefined) {
		throw new Error(`no button « ${name} » not pressed`);
	}
	return button;
}

/**
 * The buttons without a box: Stats and − of the bar of the tree, the crosses of the stats and of
 * the search, Set II not shown in the bar, then on the switch, square in its box.
 */
function buttonsWithoutABox(): Element[] {
	return [
		...['Stats', 'Zoom out', 'Close the stats', 'Clear the search', 'Set II'].map((name) =>
			buttonNamed(name)
		),
		...document.querySelectorAll('.sets button[aria-pressed="false"]')
	];
}

describe('a button without a box', () => {
	it('is drawn in the weak grey, without a background nor a border, its corners its own', () => {
		mountTheButtonsWithoutABox();
		const buttons = buttonsWithoutABox();
		const weak = tokenColour('--weak');
		expect(
			buttons.map((button) => {
				const style = getComputedStyle(button);
				return [...looksOf(button), style.borderStyle, style.borderRadius, style.cursor];
			})
		).toEqual([
			[weak, 'rgba(0, 0, 0, 0)', 'none', '2px', 'pointer'],
			[weak, 'rgba(0, 0, 0, 0)', 'none', '2px', 'pointer'],
			[weak, 'rgba(0, 0, 0, 0)', 'none', '2px', 'pointer'],
			[weak, 'rgba(0, 0, 0, 0)', 'none', '2px', 'pointer'],
			[weak, 'rgba(0, 0, 0, 0)', 'none', '2px', 'pointer'],
			[weak, 'rgba(0, 0, 0, 0)', 'none', '0px', 'pointer']
		]);
	});

	it('takes the colour of the text on hover, a transparent tile behind it', async () => {
		// At once: the colour of a set of the bar moves in 120 ms otherwise.
		await commands.setMotion('reduce');
		mountTheButtonsWithoutABox();
		const buttons = buttonsWithoutABox();
		const onHover = [];
		for (const button of buttons) {
			await userEvent.hover(button);
			onHover.push(looksOf(button));
		}
		const tile = [tokenColour('--text'), backgroundOf('var(--hover-tile)')];
		expect(onHover).toEqual(buttons.map(() => tile));
	});

	it('keeps the set shown in the bar in its colour, without a fill, a tile behind it on hover', async () => {
		// At once: the colour of a set of the bar moves in 120 ms otherwise.
		await commands.setMotion('reduce');
		mountTheButtonsWithoutABox();
		const setOne = document.querySelector('.bottom-bar [aria-pressed="true"]');
		if (setOne === null) {
			throw new Error('no set shown in the bar');
		}
		const atRest = looksOf(setOne);
		await userEvent.hover(setOne);
		expect([setOne.textContent.trim(), atRest, looksOf(setOne)]).toEqual([
			'Set I',
			[tokenColour('--tree-set-1'), 'rgba(0, 0, 0, 0)'],
			[tokenColour('--tree-set-1'), backgroundOf('var(--hover-tile)')]
		]);
	});
});
