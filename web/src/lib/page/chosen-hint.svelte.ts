// The hint chosen in the Inventory tab (specs.md, Window layout: the Inventory tab): one source,
// which a click on a slot or a tile of the tab and a line of the window of « N changes » choose.

import type { InventoryCell } from '#lib/core.ts';
import { isSameCell } from '#lib/inventory/inventory-layout.ts';

/** A hint chosen: the one a slot draws at the level, or a hint upcoming, on its cell at its level. */
export type HintChoice =
	{ kind: 'slot'; cell: InventoryCell } | { kind: 'upcoming'; cell: InventoryCell; level: number };

/** Whether two choices choose the same hint. */
export function isSameChoice(choice: HintChoice, other: HintChoice | undefined): boolean {
	if (other === undefined || !isSameCell(choice.cell, other.cell)) {
		return false;
	}
	switch (choice.kind) {
		case 'slot':
			return other.kind === 'slot';
		case 'upcoming':
			return other.kind === 'upcoming' && other.level === choice.level;
	}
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
