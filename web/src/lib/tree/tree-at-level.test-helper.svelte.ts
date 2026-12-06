// The passives of the build at the level the canvas of the browser tests draws, which a test
// changes as the level band would.

import type { TreeAtLevel } from '#lib/core.ts';
import { noPassiveAt } from '#lib/page/opened-build.test-helper.ts';

class ShownTreeAtLevel {
	current = $state<TreeAtLevel>(noPassiveAt());
}

/** The passives at the level of the canvas mounted by `shownTree`, none taken when it mounts. */
export const shownTreeAtLevel = new ShownTreeAtLevel();
