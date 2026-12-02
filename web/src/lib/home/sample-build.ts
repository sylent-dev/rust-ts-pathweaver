// The sample build of Pathweaver (specs.md, Opening builds): a file of the website, `static/sample.build`, that
// « Open a sample build » of the first visit opens as a file dropped.

import { asset } from '$app/paths';
import { opening } from '#lib/page/opening.svelte.ts';

/** The name of the sample, as a file dropped has one: a file refused is named by it. */
export const SAMPLE_FILE_NAME = 'sample.build';

/**
 * Opens the sample build as a file dropped, in its place among the files given: those dropped
 * while it loads open after it. Its build opens and is shown, or the drop zone says why the file
 * is refused. A sample that can't load (the network gone) is written to the console, and nothing
 * opens.
 */
export function openSampleBuild(): Promise<void> {
	return opening.openLoaded(loadSample());
}

/** The sample as a file, none when it can't load. */
async function loadSample(): Promise<File[]> {
	try {
		const response = await fetch(asset(SAMPLE_FILE_NAME));
		if (!response.ok) {
			throw new Error(`HTTP ${String(response.status)}`);
		}
		return [new File([await response.blob()], SAMPLE_FILE_NAME, { type: 'application/json' })];
	} catch (error) {
		console.error('sample build: the file could not load', error);
		return [];
	}
}
