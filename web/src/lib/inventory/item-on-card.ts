// What the card of a slot says of the item its hint names (specs.md, Window layout: the card of a
// hinted slot; slotCardParts of js/slot-hover.js of the mock-up), from the game data: a unique with
// its tooltip, a base, a unique the game data don't know, or a name they can't look up; and the head
// of a hint (hintHead), its name, its kind and its levels, which the card on hover
// (SlotCard.svelte) and the box of the Inventory tab (HintBox.svelte) read alike.

import { levelsWords } from '#lib/cards/levels-words.ts';
import type { HintedItem, ShownCellHint } from '#lib/core.ts';
import type { UniqueOption, UniqueTooltip } from '#lib/game-data/format.ts';
import { unknownUnique } from '#lib/game-data/game-data.ts';
import { t } from '#lib/i18n.ts';
import { type GameDataState, loadedGameData } from '#lib/page/game-data.svelte.ts';
import { hintedItemName, isHintedUnique } from './slot-words.ts';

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
	if (unknownUnique(hinted, loaded) !== undefined) {
		return { kind: 'unknown-unique', gameDataVersion: loaded.version };
	}
	const found = loaded.item(hinted);
	if (found === undefined) {
		return { kind: 'not-looked-up' };
	}
	switch (found.foundIn) {
		case 'uniques':
			return { kind: 'unique', itemClass: found.unique.itemClass, tooltip: found.unique.tooltip };
		case 'bases':
			return { kind: 'base', itemClass: found.base.itemClass };
	}
}

/**
 * The head of the card of a hinted slot and of the box of the Inventory tab, which each lay it
 * their way: the name of its item, in gold for a unique, its kind under it, its levels, and the
 * item as the game data know it, for its stats.
 */
export interface HintHead {
	readonly name: string;
	readonly isNamedInGold: boolean;
	readonly kind: string;
	readonly levels: string;
	readonly namedItem: ItemOnCard;
}

/**
 * The head of a hint, at this level, from the game data of the page: `slotWords`, its slot as its
 * kind says it when the game data say nothing of its item.
 */
export function hintHead(
	{ onSlot, held }: ShownCellHint,
	slotWords: string,
	level: number,
	gameData: GameDataState
): HintHead {
	const namedItem = itemOnCard(onSlot.item, gameData);
	return {
		name: hintedItemName(onSlot.item),
		isNamedInGold: isHintedUnique(onSlot.item),
		kind: itemKindWords(namedItem, slotWords),
		levels: levelsWords(held, level),
		namedItem
	};
}

/**
 * The kind of the item, under its name: a unique by its kind and its base (« Unique gloves ·
 * Fine Bracers »), its kind alone when Path of Building doesn't have it yet; a base by its item
 * class (« Staff »); else the words of its slot, given, since the game data say nothing of it.
 */
export function itemKindWords(onCard: ItemOnCard, slotWords: string): string {
	switch (onCard.kind) {
		case 'unique': {
			// The item classes of the game data are in English, capitalized (« Gloves »).
			const kind = t('slot-card-unique-kind', { kind: onCard.itemClass.toLowerCase() });
			return onCard.tooltip === undefined
				? kind
				: `${kind}${t('cards-separator')}${onCard.tooltip.base}`;
		}
		case 'base':
			return onCard.itemClass;
		case 'unknown-unique':
		case 'not-looked-up':
			return slotWords;
	}
}

/**
 * Whether the item has stats to say, or that the data lack them (ItemStats.svelte): a unique, or
 * a unique the game data don't know.
 */
export function hasItemStats(onCard: ItemOnCard): boolean {
	switch (onCard.kind) {
		case 'unique':
		case 'unknown-unique':
			return true;
		case 'base':
		case 'not-looked-up':
			return false;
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
