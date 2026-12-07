// The bridge to the core as the page calls it (core.ts), beside the tests of the bridge in Rust
// (crates/wasm).

import { describe, expect, it } from 'vitest';
import { readTree } from './core.ts';

describe('readTree', () => {
	it('throws for a text the core can’t read as a passive tree, with the words of the core', () => {
		expect(() => readTree('{"passives":{},"links":[]}')).toThrow(
			'not a passive tree: missing field `classes` at line 1 column 26'
		);
		expect(readTree('{"passives":{},"links":[],"classes":{}}').drawnWithoutABuild()).toEqual({
			passives: [],
			links: []
		});
	});
});
