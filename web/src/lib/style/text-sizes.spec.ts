// The sizes of the text a role names (tokens.css, `--size-*`) are read through their token in every
// component, never written out again: a size written out keeps its value when the token changes
// (5d8, the code review: two were missed, a `font:` that Prettier writes over three lines and a
// custom property of a component that its `font-size` reads). A size of one block alone, whose
// value no token has, stays written in it; one that a token has but isn't of its role is named
// below.

import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const SOURCE = new URL('../../', import.meta.url);

/** The sizes written out whose value a token has, on purpose: they aren't of its role. */
const NOT_OF_THEIR_ROLE = [
	// The name of the brand, in the size of the brand, not of a heading.
	'lib/site/SiteFoot.svelte: font-size: 18px',
	// The « ? » drawn in its mark of 14 pixels, as the letters of the other marks.
	'lib/warnings/WarningMark.svelte: font-size: 10px'
];

/** The rules of a file of the interface, its comments taken out, each declaration on one line. */
function stylesOf(path: string): string {
	const text = readFileSync(new URL(path, SOURCE), 'utf8');
	const styles = path.endsWith('.svelte')
		? [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(([, style]) => style).join('\n')
		: text;
	return styles.replaceAll(/\/\*[\s\S]*?\*\//g, '').replaceAll(/\s+/g, ' ');
}

/** The files of the interface that hold styles, the tokens and the generated core aside. */
const FILES = readdirSync(SOURCE, { recursive: true, encoding: 'utf8' })
	.map((path) => path.replaceAll('\\', '/'))
	.filter((path) => /\.(svelte|css)$/.test(path))
	.filter((path) => path !== 'lib/style/tokens.css' && !path.startsWith('lib/wasm/'))
	.sort();

/** The value in pixels of each size of a role, from the tokens. */
const ROLE_SIZES = new Set(
	[
		...readFileSync(new URL('lib/style/tokens.css', SOURCE), 'utf8').matchAll(
			/--size-[\w-]+:\s*([\d.]+px);/g
		)
	].map(([, size]) => size)
);

describe('the sizes of the text', () => {
	it('are read through the token of their role in every component', () => {
		const styles = FILES.map((path) => ({ path, rules: stylesOf(path) }));
		// The custom properties a font-size reads, such as the size a parent sets for a zone.
		const readAsSizes = new Set(
			styles.flatMap(({ rules }) =>
				[...rules.matchAll(/font(?:-size)?:[^;}]*var\((--[\w-]+)/g)].map(([, name]) => name)
			)
		);
		const writtenOut = styles.flatMap(({ path, rules }) =>
			[...rules.matchAll(/(?<![\w-])(font|font-size|--[\w-]+)\s*:\s*([^;{}]+)/g)]
				.filter(
					([, property]) =>
						property === 'font' || property === 'font-size' || readAsSizes.has(property)
				)
				.filter(([, , value]) => {
					const size = /(?<![\d.])([\d.]+px)/.exec(value ?? '')?.[1];
					return size !== undefined && ROLE_SIZES.has(size);
				})
				.map(([, property, value]) => `${path}: ${property}: ${value?.trim()}`)
		);

		expect(ROLE_SIZES.size).toBe(11);
		expect(writtenOut).toEqual(NOT_OF_THEIR_ROLE);
	});
});
