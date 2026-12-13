// A storage of the library in memory for the tests without a browser, the one of the page
// (memory-storage.ts) with each write of the open builds counted and timed
// (library-storage.browser.spec.ts tries IndexedDB itself).

import type { StoredOpenBuilds, LibraryBuild, LibraryStorage } from './library-storage.ts';
import { memoryStorage } from './memory-storage.ts';

/** A storage in memory, and what was written to it. */
export interface CountedStorage extends LibraryStorage {
	/** The builds of the library, by the key of their content. */
	readonly builds: Map<string, LibraryBuild>;
	/** The open builds written, in the order of their writes. */
	readonly openBuildsWritten: StoredOpenBuilds[];
}

/**
 * A storage in memory, holding these builds and open builds; each write of the open builds waits
 * for `openBuildsWrite` (by default, none), as a disk that takes its time.
 */
export function countedStorage({
	builds = [],
	openBuilds,
	openBuildsWrite = () => Promise.resolve()
}: {
	builds?: LibraryBuild[];
	openBuilds?: StoredOpenBuilds;
	openBuildsWrite?: () => Promise<void>;
} = {}): CountedStorage {
	const stored = new Map(builds.map((build) => [build.contentKey, build]));
	const storage = memoryStorage(stored);
	const openBuildsWritten: StoredOpenBuilds[] = [];
	return {
		...storage,
		builds: stored,
		openBuildsWritten,
		readOpenBuilds: async () => (await storage.readOpenBuilds()) ?? openBuilds,
		writeOpenBuilds: async (written) => {
			await openBuildsWrite();
			await storage.writeOpenBuilds(written);
			openBuildsWritten.push(written);
		}
	};
}
