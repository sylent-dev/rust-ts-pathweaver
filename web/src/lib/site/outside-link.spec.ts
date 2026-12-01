import { describe, expect, it } from 'vitest';
import { outsideLink } from './outside-link.ts';

describe('a link out of the website', () => {
	it('opens in a new tab without a hold on the page, and says it in its name', () => {
		expect(outsideLink('https://sylent.art', 'by Sylent')).toEqual({
			href: 'https://sylent.art',
			target: '_blank',
			rel: 'noopener noreferrer',
			'aria-label': 'by Sylent (opens in a new tab)'
		});
	});
});
