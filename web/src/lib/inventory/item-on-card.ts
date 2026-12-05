// What the card of a slot says of the item its hint names (specs.md, Window layout: the card of a
// hinted slot; slotCardParts of js/slot-hover.js of the mock-up), from the game data: a unique with
// its tooltip, a base, a unique the game data don't know, or a name they can't look up. The card on
// hover (SlotCard.svelte) and, at 6g, the box of the Inventory tab read it alike.

import type { HintedItem } from '#lib/core.ts';
import type { UniqueOption, UniqueTooltip } from '#lib/game-data/format.ts';
import { type GameDataState, loadedGameData } from '#lib/page/game-data.svelte.ts';

/** The item a hint names, as its card says it. */
export type ItemOnCard =
	/** A unique of the game data; its tooltip absent when Path of Building doesn't have it yet. */
	| { kind: 'unique'; itemClass: string; tooltip: UniqueTooltip | undefined }
	/** A base of the game data, by its item class (« Staff »). */
	| { kind: 'base'; itemClass: string }
	/** A unique the game data of this version of the game don't know. */
	| { kind: 'unknown-unique'; gameDataVersion: string }
	/**
	 * A name the game data can't look up: a free text of its author (« Any Belt »), a hint
	 * without text, or any name while the game data load or when they couldn't.
	 */
	| { kind: 'not-looked-up' };

/** The item a hint names, as its card says it, from the game data of the page. */
export function itemOnCard(hinted: HintedItem, gameData: GameDataState): ItemOnCard {
	const loaded = loadedGameData(gameData);
	if (loaded === undefined) {
		return { kind: 'not-looked-up' };
	}
	const found = loaded.item(hinted);
	if (found === undefined) {
		return hinted.kind === 'unique'
			? { kind: 'unknown-unique', gameDataVersion: loaded.version }
			: { kind: 'not-looked-up' };
	}
	switch (found.foundIn) {
		case 'uniques':
			return { kind: 'unique', itemClass: found.unique.itemClass, tooltip: found.unique.tooltip };
		case 'bases':
			return { kind: 'base', itemClass: found.base.itemClass };
	}
}

/** Whether its card names the item by its kind, the slot then said with its levels. */
export function isKnownItem(onCard: ItemOnCard): boolean {
	switch (onCard.kind) {
		case 'unique':
		case 'base':
			return true;
		case 'unknown-unique':
		case 'not-looked-up':
			return false;
	}
}

/** The lines of an option of a unique, its implicits then its other stats, as its chip's tooltip. */
export function optionLines(option: UniqueOption): string {
	return [...option.implicits, ...option.explicits].join('\n');
}
