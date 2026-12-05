// The level the Inventory tab of the browser tests is shown at, which a test moves as the level band
// would.

class TabLevel {
	current = $state(1);
}

/** The level of the tab mounted by `tabOf`, 1 when it mounts. */
export const tabLevel = new TabLevel();
