// The hint chosen in the Inventory tab (specs.md, Window layout: the Inventory tab): one source,
// which a click on a slot or a tile of the tab and a line of the window of « N changes » choose.

import type { HintedItem, InventoryCell, SlotHint } from '#lib/core.ts';
import { isSameCell } from '#lib/inventory/inventory-cells.ts';
import { weaponSetOf } from '#lib/inventory/inventory-layout.ts';
import { openBuilds } from './open-builds.svelte.ts';
import { shownWeaponSet } from './weapon-set.svelte.ts';

/** A hint upcoming: the hint on the slot its file writes, and the level it comes at. */
export interface UpcomingChoice {
	readonly hint: SlotHint;
	readonly level: number;
}

/**
 * A hint chosen: the one a slot draws at the level, a hint upcoming, or the hint a line of the
 * window of « N changes » names, on the slot its file writes.
 */
export type HintChoice =
	| { kind: 'slot'; cell: InventoryCell }
	| ({ kind: 'upcoming' } & UpcomingChoice)
	| { kind: 'change'; hint: SlotHint };

/** Whether two choices choose the same hint. */
export function isSameChoice(choice: HintChoice, other: HintChoice | undefined): boolean {
	switch (choice.kind) {
		case 'slot':
			return other?.kind === 'slot' && isSameCell(choice.cell, other.cell);
		case 'upcoming':
			return other?.kind === 'upcoming' && isSameUpcoming(choice, other);
		case 'change':
			return other?.kind === 'change' && isSameHintOnSlot(choice.hint, other.hint);
	}
}

/**
 * Whether two hints upcoming are the same: two may come on one cell at one level, the core keeping
 * apart two items on one slot.
 */
export function isSameUpcoming(upcoming: UpcomingChoice, other: UpcomingChoice): boolean {
	return upcoming.level === other.level && isSameHintOnSlot(upcoming.hint, other.hint);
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

/**
 * The hint chosen in the build shown, the same whichever level is shown, and whether it was just
 * chosen. Each build keeps its own, as it keeps its level (the owner, 2026-12-05), and forgets it
 * with its level when it closes: a build shows the hint new at the level until one is chosen in it.
 */
export class ChosenHint {
	/** The hint chosen in each open build, by the key of its content. */
	#choices = $state.raw<Readonly<Record<string, HintChoice>>>({});
	#isJustChosen = $state(false);

	/** The hint chosen in the build shown, none until one is: the tab then shows the hint new at the level. */
	get current(): HintChoice | undefined {
		return this.#choices[shownBuildKey()];
	}

	/**
	 * Whether the hint was just chosen, another than before: the edge of its slot flashes once,
	 * never when it is drawn again for another reason (the level, the weapon set). The tab settles
	 * it once its slot has flashed, at once when no slot draws it, and when it is left; with less
	 * motion, where nothing flashes, it stays until then, without a trace.
	 */
	get isJustChosen(): boolean {
		return this.#isJustChosen;
	}

	/** Chooses a hint in the build shown. */
	choose(choice: HintChoice): void {
		this.#isJustChosen = !isSameChoice(choice, this.current);
		this.#choices = { ...this.#choices, [shownBuildKey()]: choice };
	}

	/** Once its edge has flashed, or when no slot draws it. */
	settle(): void {
		this.#isJustChosen = false;
	}

	/** Forgets the hint chosen in a build, which a build opened again starts without. */
	forgetIn(contentKey: string): void {
		this.#choices = Object.fromEntries(
			Object.entries(this.#choices).filter(([key]) => key !== contentKey)
		);
	}

	/** Forgets the hints chosen, as a fresh page has none. */
	forget(): void {
		this.#choices = {};
		this.#isJustChosen = false;
	}
}

/** The key of the build shown; empty without one, in the tests of the tab alone. */
function shownBuildKey(): string {
	return openBuilds.current?.contentKey ?? '';
}

/** The hint chosen in the Inventory tab. */
export const chosenHint = new ChosenHint();
// Forgotten with the level of its build when it closes, however it closes.
openBuilds.whenClosed((contentKey) => {
	chosenHint.forgetIn(contentKey);
});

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
