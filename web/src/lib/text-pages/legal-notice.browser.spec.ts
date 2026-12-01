// The legal notice in a real browser (specs.md, Window layout: the legal notice): its title, its four
// parts and their links in a new tab, in the format of that of Exile Market, the way back to the
// home page under them.

import { flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import '#lib/style/tokens.css';
import '#lib/style/base.css';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import LegalNotice from './LegalNotice.svelte';

beforeEach(async () => {
	await page.viewport(1280, 900);
	mountForTest(LegalNotice, { target: document.body });
	flushSync();
});

afterEach(async () => {
	unmountEveryComponent();
	await resetPageState();
});

const notice = page.getByRole('article');

describe('the legal notice', () => {
	it('says its four parts under its title, their links in a new tab', () => {
		const parts = [...notice.element().querySelectorAll('section')].map((part) => [
			part.querySelector('h2')?.textContent,
			[...part.querySelectorAll('p')].map((line) => {
				const link = line.querySelector('a');
				return link === null
					? line.textContent
					: [line.textContent, link.href, link.target, link.getAttribute('aria-label')];
			})
		]);

		expect(notice.element().querySelector('h1')?.textContent).toBe('Legal notice');
		expect(parts).toEqual([
			[
				'Publisher',
				[
					'Sylent, a natural person, publishes this site on a non-professional basis.',
					"As article 1-1, II of the law of 21 June 2004 (LCEN) allows, the publisher doesn't show their identity here: the host named below holds it, through the publisher's account.",
					[
						'To contact the publisher: open an issue on GitHub.',
						'https://github.com/sylent-dev/rust-ts-pathweaver/issues',
						'_blank',
						'open an issue on GitHub (opens in a new tab)'
					]
				]
			],
			[
				'Host',
				[
					'Cloudflare, Inc.',
					'101 Townsend Street, San Francisco, CA 94107, United States',
					'+1 650 319 8930'
				]
			],
			[
				'Personal data',
				[
					'Pathweaver reads your .build files in your browser and keeps your builds there: nothing is sent anywhere. It has no account, no form, no cookie and no statistics.',
					[
						'Cloudflare, which serves the site, sees the address of each visit to deliver its pages: its privacy policy.',
						'https://www.cloudflare.com/privacypolicy/',
						'_blank',
						'its privacy policy (opens in a new tab)'
					]
				]
			],
			[
				'Credits',
				[
					'Manrope and Archivo, under the SIL Open Font License.',
					'The passive tree from the data export of Grinding Gear Games.',
					[
						'RePoE, © 2016 brather1ng, under the MIT License.',
						'https://github.com/repoe-fork/repoe/blob/master/LICENSE.md',
						'_blank',
						'MIT License (opens in a new tab)'
					],
					[
						'Path of Building Community, © 2016 David Gowor, under the MIT License.',
						'https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/blob/dev/LICENSE.md',
						'_blank',
						'MIT License (opens in a new tab)'
					],
					'Path of Exile and its images belong to Grinding Gear Games.'
				]
			]
		]);
	});

	it('spaces its title and its parts as the legal notice of Exile Market', () => {
		const title = notice.element().querySelector('h1');
		const [first, second] = [...notice.element().querySelectorAll('section')];
		if (title === null || first === undefined || second === undefined) {
			throw new Error('the notice has no title or fewer than two parts');
		}
		const titleStyle = getComputedStyle(title);

		expect([
			titleStyle.paddingTop,
			titleStyle.paddingBottom,
			titleStyle.fontSize,
			titleStyle.textTransform,
			second.getBoundingClientRect().top - first.getBoundingClientRect().bottom,
			first.getBoundingClientRect().width
		]).toEqual(['64px', '64px', '33.28px', 'uppercase', 32, 680]);
	});

	it('leads back to the home page, 32 pixels under its last part', async () => {
		const back = notice.getByRole('link', { name: 'Back to the home page' });
		const lastPart = [...notice.element().querySelectorAll('section')].at(-1);

		await expect.element(back).toHaveAttribute('href', '/');
		expect(
			back.element().getBoundingClientRect().top - (lastPart?.getBoundingClientRect().bottom ?? 0)
		).toBe(32);
	});
});
