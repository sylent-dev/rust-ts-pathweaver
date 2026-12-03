// The weapon set the inventory shows (specs.md, Window layout: the switch of the weapon set): one
// source, which the drawer of the Overview and the Inventory tab both show the slots by.

import type { WeaponSet } from '#lib/inventory/inventory-layout.ts';

/** The weapon set shown, the same whichever build is shown. */
export class ShownWeaponSet {
	#weaponSet = $state<WeaponSet>(1);

	/** The weapon set shown: the first until another is chosen. */
	get current(): WeaponSet {
		return this.#weaponSet;
	}

	/** Shows a weapon set. */
	show(weaponSet: WeaponSet): void {
		this.#weaponSet = weaponSet;
	}
}

/** The weapon set the inventory shows. */
export const shownWeaponSet = new ShownWeaponSet();
