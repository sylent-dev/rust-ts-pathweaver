// The open builds of the page kept as they change (specs.md, Library): their order in the band,
// the level each is shown at, the one shown, to open again at the next visit.

import type { OpenBuilds } from '#lib/page/open-builds.svelte.ts';
import type { Library } from './library.ts';
import type { StoredOpenBuilds } from './library-storage.ts';

/** The open builds as the library keeps them: plain values, which the storage copies. */
export function storedOpenBuildsOf(openBuilds: OpenBuilds): StoredOpenBuilds {
	return {
		builds: openBuilds.all.map((build) => ({
			contentKey: build.contentKey,
			level: openBuilds.levelOf(build)
		})),
		shownKey: openBuilds.current?.contentKey
	};
}

/**
 * Keeps the open builds in the library now, then each time they change: a build opened, closed or
 * moved in the band, another shown, a level. Gives the function that stops it.
 */
export function keepOpenBuildsAsTheyChange(openBuilds: OpenBuilds, library: Library): () => void {
	return $effect.root(() => {
		$effect(() => {
			library.keepOpenBuilds(storedOpenBuildsOf(openBuilds));
		});
	});
}
