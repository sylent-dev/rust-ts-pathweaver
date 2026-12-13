// A build opened from its row of the library (specs.md, Library and Window layout): its tab shown
// when it is open, else its file opened again as a file dropped, which makes it the first of the
// library, opened « today ».

import { openBuilds } from '#lib/page/open-builds.svelte.ts';
import { opening } from '#lib/page/opening.svelte.ts';
import { fileOfStoredBuild, library } from './library.ts';

/**
 * Shows the build of a content key when it is open, at the level it was left at, without opening
 * it again; else opens its file, kept in the library, after the files given before it. Nothing
 * opens when the library no longer holds it.
 */
export function openFromLibrary(contentKey: string): Promise<void> {
	if (openBuilds.all.some((build) => build.contentKey === contentKey)) {
		openBuilds.show(contentKey);
		return Promise.resolve();
	}
	return opening.openLoaded(
		library
			.storedBuild(contentKey)
			.then((stored) => (stored === undefined ? [] : [fileOfStoredBuild(stored)]))
	);
}
