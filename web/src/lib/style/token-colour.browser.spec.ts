// The probes of the colours of the tokens of the style, in a real browser.

import { describe, expect, it } from 'vitest';
import './tokens.css';
import { backgroundOf, tokenColour } from './token-colour.test-helper.ts';

describe('the colour of a token of the style', () => {
	it('is the colour the browser computes for it', () => {
		expect(tokenColour('--accent')).toBe('rgb(96, 165, 250)');
	});

	it('throws for a token missing from the style, rather than the colour inherited', () => {
		expect(() => tokenColour('--no-such-token')).toThrow('no token --no-such-token in the style');
	});
});

describe('the colour of a background', () => {
	it('is the colour the browser computes for it', () => {
		expect(backgroundOf('var(--accent)')).toBe('rgb(96, 165, 250)');
	});

	it('throws for a token it names missing from the style, rather than a transparent background', () => {
		expect(() =>
			backgroundOf('color-mix(in srgb, var(--accent) 20%, var(--no-such-token))')
		).toThrow('no token --no-such-token in the style');
	});
});
