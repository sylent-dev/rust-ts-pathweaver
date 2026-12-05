// A slot of the inventory and the item of its hint in words, where the drawing doesn't show them:
// the list of the slots it has no place for, and the tiles of « Upcoming » of the Inventory tab
// (specs.md, Window layout: the Inventory tab, « 65 · Weapon · Set II », « Ring · left »,
// « Flask · mana », « Charm · 2 »); and whether the item of a hint is a unique, as it says it.

import type { HintedItem, InventoryCell } from '#lib/core.ts';
import { t } from '#lib/i18n.ts';
import { weaponSetOf } from './inventory-layout.ts';

/** The name of the item a hint names, or that it names none. */
export function hintedItemName(item: HintedItem): string {
	return item.kind === 'unnamed' ? t('inventory-hint-without-text') : item.name;
}

/**
 * Whether a hint names a unique, as its hint says it, even one the game data don't know or while
 * they load (the owner, 2026-12-05): its name in the gold of a unique on its card, in the box of
 * the Inventory tab and on its tile, tagged « unique » in the changes of a level.
 */
export function isHintedUnique(item: HintedItem): boolean {
	return item.kind === 'unique';
}

/**
 * A cell in words: the name of its slot, then, where the game has several, which one: the weapon
 * set of a weapon or an offhand, the side of a ring, the flask of life or of mana, the number of
 * a charm.
 */
export function cellInWords(cell: InventoryCell): string {
	const slotName = t('slot-name', { slot: cell.slot });
	const which = whichOfTheSlot(cell);
	return which === undefined ? slotName : `${slotName}${t('cards-separator')}${which}`;
}

/** Which of the slots of its kind a cell is, none where the game has one. */
function whichOfTheSlot({ slot, column }: InventoryCell): string | undefined {
	const weaponSet = weaponSetOf(slot);
	if (weaponSet !== undefined) {
		return t('weapon-set-name', { set: weaponSet });
	}
	switch (slot) {
		case 'Ring1':
			return t('inventory-ring-left');
		case 'Ring2':
			return t('inventory-ring-right');
		case 'Flask1':
			return column === 0 ? t('inventory-flask-life') : t('inventory-flask-mana');
		case 'Charm1':
			return String(column + 1);
		default:
			return undefined;
	}
}
