// What a slot of the inventory holds, from the item its hint names and the game data (specs.md,
// Window layout: the drawing; 2k2c of the mock-up): the image of an item of the game, the words
// of a free text of its author, or an id the game data don't know.

import type { HintedItem } from '#lib/core.ts';
import { type GameDataState, loadedGameData } from '#lib/page/game-data.svelte.ts';

/** What a hinted slot holds. */
export type SlotContent =
	/** An item of the game data, drawn by its image. */
	| { kind: 'image'; address: string; name: string }
	/**
	 * A text of the author, which names no item of the game data (« Any Belt »), or none for a hint
	 * without one; a grey sticky note in a box too small for its words.
	 */
	| { kind: 'free-text'; words: string | undefined }
	/** A unique the game data don't know: its name and the yellow sticky note « ? ». */
	| { kind: 'unknown'; name: string };

/**
 * What a slot holds for the item its hint names, none while the game data load. When they
 * couldn't load, every name is drawn as its words: the page can't tell an unknown unique.
 */
export function slotContent(item: HintedItem, gameData: GameDataState): SlotContent | undefined {
	if (gameData.kind === 'loading') {
		return undefined;
	}
	if (item.kind === 'unnamed') {
		return { kind: 'free-text', words: undefined };
	}
	const loaded = loadedGameData(gameData);
	const address = loaded?.itemImage(item);
	if (address !== undefined) {
		return { kind: 'image', address, name: item.name };
	}
	if (loaded !== undefined && item.kind === 'unique' && loaded.item(item) === undefined) {
		return { kind: 'unknown', name: item.name };
	}
	// A free text, an item without an image, or game data that couldn't load.
	return { kind: 'free-text', words: item.name };
}
