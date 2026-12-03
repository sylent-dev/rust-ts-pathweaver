// The favicon (static/favicon.svg, specs.md, The brand) is a file the browser fetches on its own,
// outside the components: these tests keep it the mark of LogoMark.svelte, its frame in the accent
// of the tokens, and linked from the head of every page.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LOGO_MARK_FRAME_PATH, LOGO_MARK_P_PATH, LOGO_MARK_VIEW_BOX } from './logo-mark.ts';

const readProjectFile = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const favicon = readProjectFile('../../../static/favicon.svg');

/** The attributes of the path of `favicon` that draws `d`, or undefined if none draws it. */
function attributesOfPathDrawing(d: string): string | undefined {
	return [...favicon.matchAll(/<path([^>]*)\/>/g)]
		.map(([, attributes]) => attributes ?? '')
		.find((attributes) => attributes.includes(`d="${d}"`));
}

describe('the favicon', () => {
	it('draws the mark in the square of LogoMark.svelte', () => {
		expect(favicon).toContain(`viewBox="${LOGO_MARK_VIEW_BOX}"`);
		expect(favicon.match(/<path/g)).toHaveLength(2);
	});

	it('draws the frame of the mark in the accent of the tokens', () => {
		const accent = /--accent:\s*([^;]+);/.exec(readProjectFile('../style/tokens.css'))?.[1];
		expect(accent).toBeDefined();
		expect(attributesOfPathDrawing(LOGO_MARK_FRAME_PATH)).toContain(`fill="${accent}"`);
	});

	it('draws the P of the mark dark, or light when the system is dark', () => {
		expect(attributesOfPathDrawing(LOGO_MARK_P_PATH)).toContain('class="p"');
		expect(favicon).toMatch(
			/\.p\{fill:#15141a\}@media \(prefers-color-scheme:dark\)\{\.p\{fill:#fbfbfe\}\}/
		);
	});

	it('is linked from the head of every page', () => {
		expect(readProjectFile('../../app.html')).toContain(
			'<link rel="icon" href="%sveltekit.assets%/favicon.svg" type="image/svg+xml" />'
		);
	});
});
