// A build removed from its row of the library (specs.md, Library): out of the library for good,
// its row gone, and its tab closed when it is open.

import { openBuilds } from '#lib/page/open-builds.svelte.ts';
import { library } from './library.ts';
import { libraryRows } from './library-rows.svelte.ts';

/** Removes the build of a content key from the library for good, and closes its tab when it is open. */
export function removeFromLibrary(contentKey: string): void {
	openBuilds.close(contentKey);
	library.remove(contentKey);
	libraryRows.remove(contentKey);
}
