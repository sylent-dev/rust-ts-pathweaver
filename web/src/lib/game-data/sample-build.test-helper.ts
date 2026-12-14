// The sample build of the website (`static/sample.build`), read by the core for the tests that run
// without a browser (they read the file from the disk).

import { readFileSync } from 'node:fs';
import { KeptBuild, readBuildFile } from '#lib/core.ts';

/** The bytes of the sample build of the website. */
const sampleFile = readFileSync(new URL('../../../static/sample.build', import.meta.url));

/** What a test reads of the sample build, kept by the core while it reads, then let go. */
export function readTheSample<Read>(read: (sample: KeptBuild) => Read): Read {
	const sample = readBuildFile(sampleFile);
	if (!(sample instanceof KeptBuild)) {
		throw new Error(`not a build: ${JSON.stringify(sample)}`);
	}
	try {
		return read(sample);
	} finally {
		sample.free();
	}
}
