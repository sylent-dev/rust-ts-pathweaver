// The probe of the colour of a token of the style, in a real browser.

import { describe, expect, it } from 'vitest';
import './tokens.css';
import { tokenColour } from './token-colour.test-helper.ts';

describe('the colour of a token of the style', () => {
	it('is the colour the browser computes for it', () => {
		expect(tokenColour('--accent')).toBe('rgb(96, 165, 250)');
	});

	it('throws for a token missing from the style, rather than the colour inherited', () => {
		expect(() => tokenColour('--no-such-token')).toThrow('no token --no-such-token in the style');
	});
});
