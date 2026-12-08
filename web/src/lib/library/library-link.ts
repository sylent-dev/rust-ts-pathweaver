// The links that lead to the library (specs.md, Window layout): the brand and My library of the
// band of the site, the brand of the pages of text. Each is a link to the home page, which shows
// the library once no build is shown.

import { openBuilds } from '#lib/page/open-builds.svelte.ts';

/**
 * Shows no build, so that the home page a link leads to is the library, when the link is followed
 * in this page; nothing when the browser opens it elsewhere (a key held for a new tab or window,
 * as the router of SvelteKit reads it), so that this page keeps the build it shows.
 */
export function showLibraryOnFollow(event: MouseEvent): void {
	if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
		return;
	}
	openBuilds.showNone();
}
