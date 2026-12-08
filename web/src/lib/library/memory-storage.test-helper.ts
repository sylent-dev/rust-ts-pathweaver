// A storage of the library in memory, for the tests without a browser: what IndexedDB keeps, with
// each write counted (library-storage.browser.spec.ts tries IndexedDB itself).

import type { KeptOpenBuilds, LibraryBuild, LibraryStorage } from './library-storage.ts';

/** A storage in memory, and what was written to it. */
export interface MemoryStorage extends LibraryStorage {
	/** The builds of the library, by the key of their content. */
	readonly builds: Map<string, LibraryBuild>;
	/** The open builds written, in the order of their writes. */
	readonly openBuildsWritten: KeptOpenBuilds[];
}

/**
 * A storage in memory, holding these builds and open builds; each write of the open builds waits
 * for `openBuildsWrite` (by default, none), as a disk that takes its time.
 */
export function memoryStorage({
	builds = [],
	openBuilds,
	openBuildsWrite = () => Promise.resolve()
}: {
	builds?: LibraryBuild[];
	openBuilds?: KeptOpenBuilds;
	openBuildsWrite?: () => Promise<void>;
} = {}): MemoryStorage {
	const kept = new Map(builds.map((build) => [build.contentKey, build]));
	const openBuildsWritten: KeptOpenBuilds[] = [];
	return {
		builds: kept,
		openBuildsWritten,
		readBuild: (contentKey) => Promise.resolve(kept.get(contentKey)),
		readBuilds: () => Promise.resolve([...kept.values()]),
		writeBuild: (build) => {
			kept.set(build.contentKey, build);
			return Promise.resolve();
		},
		readOpenBuilds: () => Promise.resolve(openBuildsWritten.at(-1) ?? openBuilds),
		writeOpenBuilds: async (written) => {
			await openBuildsWrite();
			openBuildsWritten.push(written);
		}
	};
}
