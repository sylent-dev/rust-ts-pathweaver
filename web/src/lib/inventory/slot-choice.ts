// The choice of a hint by a click on its slot, in the Inventory tab (specs.md, Window layout: the
// Inventory tab): a slot of the drawing, or a line of the slots it has no place for; the box of the
// slot shown edged in the accent, which flashes once when it is chosen (the global sheet, base.css).

import type { Attachment } from 'svelte/attachments';
import { on } from 'svelte/events';
import type { InventoryCell } from '#lib/core.ts';
import { isSameCell } from './inventory-layout.ts';

/** What a click on a hinted slot does, where its hint is chosen (the Inventory tab). */
export interface SlotChoice {
	/** The cell whose hint the box shows; none when it shows a hint upcoming. */
	readonly shownCell: InventoryCell | undefined;
	/** Whether the hint shown was just chosen: the edge of its slot flashes once. */
	readonly isJustChosen: boolean;
	choose(cell: InventoryCell): void;
	/** Once the edge has flashed, or its flash was cut short. */
	settle(): void;
}

/** Whether the box shows the hint of this cell, its box then edged in the accent. */
export function isShownCell(choice: SlotChoice | undefined, cell: InventoryCell): boolean {
	return choice?.shownCell !== undefined && isSameCell(choice.shownCell, cell);
}

/**
 * Settles the choice once the flash of the box of the slot has ended, or was cut short (the level
 * or the weapon set changed during it): its own animation, not one of its content, which bubbles
 * up to it.
 */
export function settlesAfterItsFlash(choice: SlotChoice): Attachment<HTMLElement> {
	return (box) => {
		const settleOwn = (event: AnimationEvent): void => {
			if (event.target === box) {
				choice.settle();
			}
		};
		const stopEnd = on(box, 'animationend', settleOwn);
		const stopCancel = on(box, 'animationcancel', settleOwn);
		return () => {
			stopEnd();
			stopCancel();
		};
	};
}
