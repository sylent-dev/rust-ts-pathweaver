// The field of the search in the tree on the page of a build, in a real browser: the text typed,
// how many passives it finds in the build and in the tree, Esc and the cross that empty it, one
// text for the page, kept from a tab to the other and at every level.

import { flushSync } from 'svelte';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import BuildTabPanel from '#lib/build/BuildTabPanel.svelte';
import type { TreeAtLevel } from '#lib/core.ts';
import type { GameData } from '#lib/game-data/game-data.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { shownTab } from '#lib/page/build-tab.svelte.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { openBuilds } from '#lib/page/open-builds.svelte.ts';
import { keptInTests, noPassiveAt, openedBuild } from '#lib/page/opened-build.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import { treeSearch } from '#lib/page/tree-search.svelte.ts';
import { passivesFound } from './passive-search.ts';
import { pixelAt } from './tree.test-helper.ts';
import '#lib/style/tokens.css';
import '#lib/style/base.css';

let gameData: GameData;
beforeAll(async () => {
	gameData = await pageGameData.load();
});

afterEach(async () => {
	unmountEveryComponent();
	await resetPageState();
	document.body.replaceChildren();
});

/**
 * A build that takes, of the passives drawn without a build that « crit hit » finds, the first at
 * every level and the second later, after level 50.
 */
function buildTakingTwoCritHits() {
	const found = [
		...(passivesFound(gameData.passiveTree.drawn.passives, gameData.passiveText, 'crit hit') ?? [])
	];
	const [first, second] = found;
	if (first === undefined || second === undefined) {
		throw new Error('« crit hit » finds fewer than two passives');
	}
	const treeAt = (_tree: unknown, level: number): TreeAtLevel => {
		const passives: TreeAtLevel['passives'] = [
			{ drawnPlace: first, state: 'taken', weaponSets: 'bothSets', heldSince: 1 }
		];
		if (level <= 50) {
			passives.push({
				drawnPlace: second,
				state: 'takenLater',
				weaponSets: 'bothSets',
				heldSince: undefined
			});
		}
		return { ...noPassiveAt(), passives };
	};
	return { ...openedBuild('a build'), kept: keptInTests({ treeAt }) };
}

/** The panel of the tabs of the build shown, in a page of 960 pixels, this build open. */
async function panelOf(build = openedBuild('a build')): Promise<HTMLElement> {
	await page.viewport(960, 800);
	openBuilds.open(build);
	const target = document.createElement('div');
	target.style.cssText = 'position: absolute; left: 0; top: 0; width: 960px;';
	document.body.append(target);
	mountForTest(BuildTabPanel, {
		target,
		props: {
			id: 'panel',
			get build() {
				const shown = openBuilds.current;
				if (shown === undefined) {
					throw new Error('no build shown');
				}
				return shown;
			}
		}
	});
	flushSync();
	return target;
}

/** The field of the search in the panel. */
function fieldIn(panel: HTMLElement): HTMLInputElement {
	const input = panel.querySelector<HTMLInputElement>('input[type="search"]');
	if (input === null) {
		throw new Error('no field of the search');
	}
	return input;
}

/** What the field says of the passives found, none while it searches nothing. */
function countIn(panel: HTMLElement): string | undefined {
	return panel.querySelector('output')?.textContent.trim();
}

describe('the field of the search in the tree', () => {
	it('lies over the top left of the tree, its words said before a text is typed', async () => {
		const panel = await panelOf();
		const field = page.elementLocator(fieldIn(panel));

		await expect.element(field).toHaveAttribute('placeholder', 'Search passives');
		await expect.element(field).toHaveAccessibleName('Search the passives of the tree');
		const box = fieldIn(panel).closest('div')?.getBoundingClientRect();
		const canvas = panel.querySelector('canvas')?.getBoundingClientRect();
		expect([box?.left, box?.top]).toEqual([(canvas?.left ?? 0) + 10, (canvas?.top ?? 0) + 10]);
		expect(countIn(panel)).toBeUndefined();
	});

	it('says how many passives found the build takes, now or later, and the tree draws', async () => {
		const panel = await panelOf(buildTakingTwoCritHits());
		openBuilds.showLevel(40);

		await userEvent.type(fieldIn(panel), 'crit hit');
		flushSync();

		expect(treeSearch.typed).toBe('crit hit');
		expect(countIn(panel)).toBe('2 in the build · 53 in the tree');
		openBuilds.showLevel(60);
		flushSync();
		expect(countIn(panel)).toBe('1 in the build · 53 in the tree');
	});

	it('says « None » in the build when it takes none, and « None found » in italics for nothing found', async () => {
		const panel = await panelOf();

		await userEvent.type(fieldIn(panel), 'crit hit');
		flushSync();
		expect(countIn(panel)).toBe('None in the build · 53 in the tree');

		await userEvent.type(fieldIn(panel), 'zzz');
		flushSync();
		expect(countIn(panel)).toBe('None found');
		const count = panel.querySelector('output');
		expect(count === null ? undefined : getComputedStyle(count).fontStyle).toBe('italic');
	});

	it('searches nothing in a text without a letter nor a digit, without a count nor a cross', async () => {
		const panel = await panelOf();

		await userEvent.type(fieldIn(panel), ' +% ');
		flushSync();

		expect(countIn(panel)).toBeUndefined();
		expect(panel.querySelector('button[aria-label="Clear the search"]')).toBeNull();
	});

	it('empties on Esc, the focus staying in the field', async () => {
		const panel = await panelOf();
		const field = fieldIn(panel);

		await userEvent.type(field, 'life');
		await userEvent.keyboard('{Escape}');
		flushSync();

		expect([treeSearch.typed, field.value]).toEqual(['', '']);
		expect(countIn(panel)).toBeUndefined();
		expect(document.activeElement).toBe(field);
	});

	it('empties by its cross, shown once a text is typed, the focus left in the field', async () => {
		const panel = await panelOf();
		const field = fieldIn(panel);

		await userEvent.type(field, 'life');
		flushSync();
		const cross = page.getByRole('button', { name: 'Clear the search' });
		await cross.click();
		flushSync();

		expect([treeSearch.typed, field.value]).toEqual(['', '']);
		await expect.element(cross).not.toBeInTheDocument();
		expect(document.activeElement).toBe(field);
	});

	it('keeps one text for the page, from the Overview to the Tree tab and for another build', async () => {
		const panel = await panelOf();
		await userEvent.type(fieldIn(panel), 'crit hit');

		shownTab.show('tree');
		flushSync();
		expect(fieldIn(panel).value).toBe('crit hit');
		expect(countIn(panel)).toBe('None in the build · 53 in the tree');

		openBuilds.open(openedBuild('another build'));
		flushSync();
		expect(fieldIn(panel).value).toBe('crit hit');
	});

	it('lays the veil over the tree once a text is typed, and takes it off once emptied', async () => {
		const panel = await panelOf();
		const canvas = panel.querySelector('canvas');
		if (canvas === null) {
			throw new Error('no canvas of the tree');
		}
		// A corner of the canvas, which the tree leaves empty: the veil at 60 % alone there.
		const cornerOpacity = () => pixelAt(canvas, 2, 2)[3];
		await expect.poll(cornerOpacity).toBe(0);

		await userEvent.type(fieldIn(panel), 'zzz');
		await expect.poll(cornerOpacity).toBe(153);

		await userEvent.keyboard('{Escape}');
		await expect.poll(cornerOpacity).toBe(0);
	});

	it('pulses the rings of the passives found on a canvas of their own, still when the system asks for less motion', async () => {
		const panel = await panelOf(buildTakingTwoCritHits());
		const rings = panel.querySelector<HTMLCanvasElement>('canvas[aria-hidden="true"]');
		if (rings === null) {
			throw new Error('no canvas of the rings');
		}
		const pulse = () => getComputedStyle(rings).animationName;
		expect(pulse()).toBe('none');

		await userEvent.type(fieldIn(panel), 'crit hit');
		flushSync();
		expect(pulse()).toMatch(/found-rings-pulse/);
		expect(getComputedStyle(rings).pointerEvents).toBe('none');

		await commands.setMotion('reduce');
		expect(pulse()).toBe('none');
	});
});
