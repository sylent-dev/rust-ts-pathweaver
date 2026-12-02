// The items the hints of a build name, read through the core as the page reads them, for the
// tests that look them up in the game data: the core loaded in Node from the bytes of its module,
// since the tests of Node have no page to fetch it.

import { readFileSync } from 'node:fs';
import {
	type CharmsOfTheGame,
	type HintedItem,
	initSync,
	KeptBuild,
	readBuildFile,
	type ShownCell
} from '#lib/wasm/pathweaver.js';

/** The levels of a character, 1 to 100: a hint is read where it applies. */
const CHARACTER_LEVELS = Array.from({ length: 100 }, (_, index) => index + 1);

/** Loads the core in Node, once whatever the number of calls. */
export function loadCoreInNode(): void {
	initSync({ module: readFileSync(new URL('../wasm/pathweaver_bg.wasm', import.meta.url)) });
}

/** A cell with its hints at a level of a build. */
export interface CellAtLevel {
	readonly level: number;
	readonly cell: ShownCell;
}

/** The cells with a hint at every level of a build, as the core places them. */
export function cellsOfEveryLevel(bytes: Uint8Array, charms: CharmsOfTheGame): CellAtLevel[] {
	const kept = readBuildFile(bytes);
	if (!(kept instanceof KeptBuild)) {
		throw new Error(`not a build: ${JSON.stringify(kept)}`);
	}
	const cells = CHARACTER_LEVELS.flatMap((level) =>
		kept.inventoryAt(level, charms).cells.map((cell) => ({ level, cell }))
	);
	kept.free();
	return cells;
}

/**
 * The items the hints of a build name, each hint once over every level it applies at (its slot
 * and its item, as the core holds it), in the order of the levels, then of the cells: the hints
 * that apply at no level (an invalid interval, an id too long) are read nowhere.
 */
export function hintedItemsOf(bytes: Uint8Array, charms: CharmsOfTheGame): HintedItem[] {
	const items = new Map<string, HintedItem>();
	for (const { cell } of cellsOfEveryLevel(bytes, charms)) {
		for (const { onSlot } of [cell.shown, ...cell.others]) {
			items.set(JSON.stringify(onSlot), onSlot.item);
		}
	}
	return [...items.values()];
}

/** The name of an item as a test lists it: its name, `(nothing)` for a hint without one. */
export function nameOf(item: HintedItem): string {
	return item.kind === 'unnamed' ? '(nothing)' : item.name;
}
