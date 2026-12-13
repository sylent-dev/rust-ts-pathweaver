// The library kept in the memory of the page (specs.md, Library): where the page keeps its builds
// when the browser refuses its storage, so that it works the same for the visit, and forgets them
// once closed. The tests without a browser use it too, for IndexedDB.

import type { StoredOpenBuilds, LibraryBuild, LibraryStorage } from './library-storage.ts';

/** A storage in the memory of the page, holding these builds, by the key of their content. */
export function memoryStorage(builds = new Map<string, LibraryBuild>()): LibraryStorage {
	let openBuilds: StoredOpenBuilds | undefined;
	return {
		readBuild: (contentKey) => Promise.resolve(builds.get(contentKey)),
		readBuilds: () => Promise.resolve([...builds.values()]),
		writeBuild: (build) => {
			builds.set(build.contentKey, build);
			return Promise.resolve();
		},
		removeBuild: (contentKey) => {
			builds.delete(contentKey);
			return Promise.resolve();
		},
		readOpenBuilds: () => Promise.resolve(openBuilds),
		writeOpenBuilds: (written) => {
			openBuilds = written;
			return Promise.resolve();
		}
	};
}
