// The hint chosen in the Inventory tab (specs.md, Window layout: the Inventory tab): one source,
// which a click on a slot or a tile of the tab and a line of the window of « N changes » choose.

import type { HintedItem, InventoryCell, SlotHint } from '#lib/core.ts';
import { isSameCell, weaponSetOf } from '#lib/inventory/inventory-layout.ts';
import { shownWeaponSet } from './weapon-set.svelte.ts';

/**
 * A hint chosen: the one a slot draws at the level, a hint upcoming on its cell at its level, or
 * the hint a line of the window of « N changes » names, on the slot its file writes.
 */
export type HintChoice =
	| { kind: 'slot'; cell: InventoryCell }
	| { kind: 'upcoming'; cell: InventoryCell; level: number }
	| { kind: 'change'; hint: SlotHint };

/** Whether two choices choose the same hint. */
export function isSameChoice(choice: HintChoice, other: HintChoice | undefined): boolean {
	switch (choice.kind) {
		case 'slot':
			return other?.kind === 'slot' && isSameCell(choice.cell, other.cell);
		case 'upcoming':
			return (
				other?.kind === 'upcoming' &&
				isSameCell(choice.cell, other.cell) &&
				other.level === choice.level
			);
		case 'change':
			return other?.kind === 'change' && isSameHintOnSlot(choice.hint, other.hint);
	}
}

/** Whether two hints name the same item on the same slot of the file. */
export function isSameHintOnSlot(hint: SlotHint, other: SlotHint): boolean {
	return hint.slot === other.slot && isSameItem(hint.item, other.item);
}

/** Whether two hints name the same item, or both none. */
function isSameItem(item: HintedItem, other: HintedItem): boolean {
	return item.kind === 'unnamed'
		? other.kind === 'unnamed'
		: other.kind === item.kind && other.name === item.name;
}

/** The hint chosen, the same whichever build or level is shown, and whether it was just chosen. */
export class ChosenHint {
	#choice = $state.raw<HintChoice | undefined>(undefined);
	#isJustChosen = $state(false);

	/** The hint chosen, none until one is: the tab then shows the hint new at the level. */
	get current(): HintChoice | undefined {
		return this.#choice;
	}

	/**
	 * Whether the hint was just chosen, another than before: the edge of its slot flashes once,
	 * never when it is drawn again for another reason (the level, the weapon set).
	 */
	get isJustChosen(): boolean {
		return this.#isJustChosen;
	}

	/** Chooses a hint. */
	choose(choice: HintChoice): void {
		this.#isJustChosen = !isSameChoice(choice, this.#choice);
		this.#choice = choice;
	}

	/** Once its edge has flashed. */
	settle(): void {
		this.#isJustChosen = false;
	}

	/** Forgets the hint chosen, as a fresh page has none. */
	forget(): void {
		this.#choice = undefined;
		this.#isJustChosen = false;
	}
}

/** The hint chosen in the Inventory tab. */
export const chosenHint = new ChosenHint();

/**
 * Chooses the hint a line of the window of « N changes » names, and shows the weapon set of a
 * weapon or an offhand, so that the drawing has its slot.
 */
export function chooseHintOfChange(hint: SlotHint): void {
	chosenHint.choose({ kind: 'change', hint });
	const weaponSet = weaponSetOf(hint.slot);
	if (weaponSet !== undefined) {
		shownWeaponSet.show(weaponSet);
	}
}
