// The weapon set shown on the whole page (specs.md, Passive tree: the weapon sets, and Window
// layout: the switch of the weapon set; the owner, 2026-12-06): one source, which the tree draws
// its links by and the drawer of the Overview and the Inventory tab show the slots by, chosen by
// the switches under the tree and those of the inventory alike.

/** A weapon set of the character: its weapon and offhand change with it, nothing else does. */
export type WeaponSet = 1 | 2;

/** The weapon sets, in the order of their switches. */
export const WEAPON_SETS: readonly WeaponSet[] = [1, 2];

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

/** The weapon set the page shows, the tree and the inventory alike. */
export const shownWeaponSet = new ShownWeaponSet();
