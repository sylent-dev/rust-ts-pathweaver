// A build as the core gives it, for the tests that open one in the page.

import type { ReadBuild } from '#lib/core.ts';

/**
 * A build of this key, named after it, from level 1 to 100, with these markers, holding nothing,
 * and kept in no core: nothing changes at any of its levels.
 */
export function openedBuild(contentKey: string, markers: number[] = []): ReadBuild {
	return {
		contentKey,
		name: contentKey,
		author: undefined,
		ascendancy: undefined,
		description: undefined,
		guide: undefined,
		levels: { lowest: 1, highest: 100, markers, changeCounts: [], isSnapshot: false },
		totals: { passives: 0, skills: 0, supports: 0, hints: 0 },
		kept: { changesAt: () => ({ changes: [] }), free: () => {} }
	};
}
