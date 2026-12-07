// The card of a passive in a real browser, on the game data of the page: its name, its kind, its
// stats, its state at the level and its weapon set, the notes of its author, see-through over the
// tree.

import { flushSync } from 'svelte';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { loadCore } from '#lib/core.ts';
import { plainText } from '#lib/markup/plain-text.test-helper.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import '#lib/style/base.css';
import '#lib/style/tokens.css';
import type { PassiveCardContent } from './passive-on-hover.ts';
import PassiveCard from './PassiveCard.svelte';

beforeAll(async () => {
	await loadCore();
	await pageGameData.load();
});

afterEach(() => {
	unmountEveryComponent();
	document.body.replaceChildren();
});

/** The card of a passive, alone on the page. */
function cardOf(card: PassiveCardContent): HTMLElement {
	const target = document.createElement('div');
	document.body.append(target);
	mountForTest(PassiveCard, { target, props: { card } });
	flushSync();
	const element = target.querySelector<HTMLElement>('.hover-card');
	if (element === null) throw new Error('no card');
	return element;
}

/** The words of each part of a card: its head, its stats and its state, its notes. */
function partsOf(card: HTMLElement) {
	const words = (selector: string) => card.querySelector(selector)?.textContent.trim();
	const allWords = (selector: string) =>
		[...card.querySelectorAll(selector)].map((element) => element.textContent.trim());
	return {
		title: words('.title-words'),
		subtitle: words('.subtitle'),
		stats: allWords('.body .stat-lines li'),
		state: words('.body .state'),
		notes: allWords('.note .author-text')
	};
}

describe('the card of a passive', () => {
	it('says a notable of the game data, its state at the level and its set, the note of its author', () => {
		const card = cardOf({
			drawnPlace: 0,
			passive: { kind: 'notable', offer: 'everyBuild', textsId: 'ranger_huntress_notable2' },
			onItsCard: {
				kind: 'takenSince',
				level: 16,
				authorNotes: { notes: [plainText('Take it early.')], more: 0 }
			},
			weaponSets: 'firstSetAlone'
		});

		expect(partsOf(card)).toEqual({
			title: 'Honed Instincts',
			subtitle: 'Notable',
			stats: ['8% increased Projectile Speed', '8% increased Attack Speed', '+10 to Dexterity'],
			state: 'Taken at level 16 · set I',
			notes: ['Take it early.']
		});
		expect(card.classList).toContain('is-over-the-tree');
		expect(card.querySelector('.art')).toBeNull();
	});

	it('says a start of an ascendancy without stats, not taken, without a note', () => {
		const card = cardOf({
			drawnPlace: 0,
			passive: {
				kind: 'ascendancyStart',
				offer: 'itsAscendancy',
				textsId: 'AscendancyRanger1Start'
			},
			onItsCard: { kind: 'notTaken' },
			weaponSets: undefined
		});

		expect(partsOf(card)).toEqual({
			title: 'Deadeye',
			subtitle: 'Ascendancy · Start',
			stats: [],
			state: 'Not taken',
			notes: []
		});
		expect(getComputedStyle(card.querySelector('.state') ?? card).marginTop).toBe('0px');
	});

	it('keeps the line break of a stat of two lines', () => {
		const card = cardOf({
			drawnPlace: 0,
			passive: { kind: 'notable', offer: 'itsAscendancy', textsId: 'AscendancyHuntress1Notable2' },
			onItsCard: { kind: 'takenLater', level: 30, authorNotes: { notes: [], more: 0 } },
			weaponSets: 'bothSets'
		});

		const stat = card.querySelector<HTMLElement>('.stat-lines li');
		expect(stat?.innerText).toBe(
			'Attacks using your Weapons have Added Physical Damage equal\nto 25% of the Accuracy Rating on the Weapon'
		);
		expect(partsOf(card).state).toBe('Taken later, at level 30');
	});
});
