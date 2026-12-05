// The Inventory tab mounted alone, for its browser tests: a build of a few cells and hints
// upcoming, and readers of what the tab shows.

import { flushSync } from 'svelte';
import type { CharmsOfTheGame, ShownCell, ShownUpcomingHint } from '#lib/core.ts';
import { plainText } from '#lib/markup/plain-text.test-helper.ts';
import { mountForTest } from '#lib/mounted-components.test-helper.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { keptInTests, openedBuild } from '#lib/page/opened-build.test-helper.ts';
import InventoryTab from './InventoryTab.svelte';
import { cellHolding } from './shown-cells.test-helper.ts';
import { tabLevel } from './tab-level.test-helper.svelte.ts';

/** What the core gives at a level, the charms of the game data given. */
type AtLevel<T> = (level: number, charms: CharmsOfTheGame) => T[];

/**
 * The tab of a build of these cells and these hints upcoming, at every level or as the core gives
 * them, and of this count of hints, alone on the page at the level of `tabLevel`, the game data of
 * the page loaded, in a window of this width.
 */
export async function tabOf(
	cells: ShownCell[] | AtLevel<ShownCell>,
	{
		upcoming = [],
		hintCount = 1,
		windowWidth = 960
	}: {
		upcoming?: ShownUpcomingHint[] | AtLevel<ShownUpcomingHint>;
		hintCount?: number;
		windowWidth?: number;
	} = {}
): Promise<HTMLElement> {
	await pageGameData.load();
	const target = document.createElement('div');
	target.style.container = 'window / inline-size';
	target.style.width = `${windowWidth}px`;
	document.body.append(target);
	const build = openedBuild('key');
	const atLevel = <T>(given: T[] | AtLevel<T>, level: number, charms: CharmsOfTheGame): T[] =>
		typeof given === 'function' ? given(level, charms) : given;
	tabLevel.current = 1;
	mountForTest(InventoryTab, {
		target,
		props: {
			build: {
				totals: { ...build.totals, hints: hintCount },
				kept: keptInTests({
					inventoryAt: (level, charms) => ({ cells: atLevel(cells, level, charms) }),
					upcomingHintsAfter: (level, charms) => ({ hints: atLevel(upcoming, level, charms) })
				})
			},
			get level() {
				return tabLevel.current;
			}
		}
	});
	flushSync();
	return target;
}

/** An element of the tab, by its selector. */
export function partOf(tab: HTMLElement, selector: string): HTMLElement {
	const part = tab.querySelector<HTMLElement>(selector);
	if (part === null) {
		throw new Error(`no ${selector}`);
	}
	return part;
}

/** Where an element is from the left and the top of the tab, and its size, in pixels. */
export function placeOf(tab: HTMLElement, part: string | Element): number[] {
	const origin = tab.getBoundingClientRect();
	const element = typeof part === 'string' ? partOf(tab, part) : part;
	const { left, top, width, height } = element.getBoundingClientRect();
	return [left - origin.left, top - origin.top, width, height].map(Math.round);
}

export const BOW = cellHolding('Weapon1', { kind: 'unique', name: 'Widowhail' });
export const UNKNOWN_SLOT = cellHolding('Pocket1', { kind: 'named', name: 'A lucky coin' });

/** A hint that comes at a level on the cell of a slot, new there, as the core gives it. */
export function upcomingAt(level: number, { cell, shown }: ShownCell): ShownUpcomingHint {
	return {
		level,
		cell,
		hint: { ...shown, held: { since: { kind: 'comesAtLevel' }, until: undefined } }
	};
}

/** The hints upcoming of a build: a staff for set II at 65, the mana flask at 70, a free text. */
export const UPCOMING = [
	upcomingAt(65, cellHolding('Weapon2', { kind: 'unique', name: 'The Searing Touch' })),
	upcomingAt(70, cellHolding('Flask1', { kind: 'named', name: 'Ultimate Mana Flask' }, 1)),
	upcomingAt(70, cellHolding('Ring1', { kind: 'unnamed' }))
];

/** The belt, its hint new at the level, with a note of its author. */
export const NEW_BELT: ShownCell = (() => {
	const belt = cellHolding('Belt1', { kind: 'unique', name: 'Headhunter' });
	return {
		...belt,
		shown: {
			...belt.shown,
			held: { since: { kind: 'comesAtLevel' }, until: undefined },
			noteUnderItem: plainText('Swap at 85.')
		}
	};
})();

/** The words of the box: its name, its kind, the line of its levels, then each of its parts. */
export function boxWordsOf(tab: HTMLElement): string[] {
	return [...tab.querySelectorAll('.hint-box :is(.name, .kind, .levels-line, .part)')].map((part) =>
		part.textContent.replace(/\s+/g, ' ').trim()
	);
}

/** Each tile of « Upcoming »: its name, then its level and its slot. */
export function tilesOf(tab: HTMLElement): string[][] {
	return [...tab.querySelectorAll('.tile')].map((tile) =>
		[...tile.querySelectorAll('.name, .level-and-slot')].map((words) => words.textContent.trim())
	);
}
