// The card of a gem in a real browser, on the game data of the page: its name, its tags, its
// icon, its description, its levels in words and the note of its author, in the construction of
// every card on hover; a gem the game data don't know, and one not looked up yet.

import { flushSync, mount, unmount } from 'svelte';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { loadCore, type MarkupText } from '#lib/core.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import '#lib/style/base.css';
import '#lib/style/tokens.css';
import GemCard from './GemCard.svelte';
import type { GemOfRow } from './skill-rows.ts';
import { lookUpGem } from './looked-up-gem.ts';

const COMET_ID = 'Metadata/Items/Gems/SkillGemComet';
const BRUTALITY_ID = 'Metadata/Items/Gems/SupportGemBrutality';
const AMANAMUS_TITHE_ID = 'Metadata/Items/Gem/SupportGemAmanamusTithe';
const PLAIN = {
	isBold: false,
	isItalic: false,
	isUnderlined: false,
	size: undefined,
	colour: undefined
};

/** The cards a test mounted, all taken off the page after it. */
let mountedCards: ReturnType<typeof mount>[] = [];

beforeAll(async () => {
	await loadCore();
	await pageGameData.load();
});

afterEach(() => {
	for (const card of mountedCards) {
		void unmount(card);
	}
	mountedCards = [];
	document.body.replaceChildren();
});

/** A gem of the game data of the page, held from the start to the last level. */
function gemOf(id: string, changes: Partial<GemOfRow> = {}): GemOfRow {
	const gem = lookUpGem(id, pageGameData.state);
	const gameData = pageGameData.state.kind === 'loaded' ? pageGameData.state.gameData : undefined;
	return {
		id,
		name: typeof gem === 'string' ? (id.split('/').at(-1) ?? id) : gem.name,
		gem,
		icon: gameData?.gemIcon(id),
		held: { since: { kind: 'theStart' }, until: undefined },
		isNew: false,
		note: undefined,
		...changes
	};
}

/** The card of a gem at level 30, alone on the page. */
function cardOf(
	gem: GemOfRow,
	{
		listedAs = 'skill',
		over = 'rows'
	}: { listedAs?: 'skill' | 'support'; over?: 'rows' | 'tree' } = {}
): HTMLElement {
	const target = document.createElement('div');
	document.body.append(target);
	mountedCards.push(mount(GemCard, { target, props: { gem, listedAs, level: 30, over } }));
	flushSync();
	const card = target.querySelector<HTMLElement>('.hover-card');
	if (card === null) throw new Error('no card');
	return card;
}

/** The words of each part of a card: its head, the paragraphs of its body, its note. */
function partsOf(card: HTMLElement) {
	const words = (selector: string) => card.querySelector(selector)?.textContent.trim();
	return {
		title: words('.title-words'),
		subtitle: words('.subtitle'),
		body: [...card.querySelectorAll('.body p')].map((paragraph) => paragraph.textContent),
		note: words('.note .author-text')
	};
}

describe('the card of a gem', () => {
	it('says a skill: its name, its tags, its description, its levels, its icon square and bare', () => {
		const card = cardOf(
			gemOf(COMET_ID, { held: { since: { kind: 'level', level: 12 }, until: 64 } })
		);

		expect(partsOf(card)).toEqual({
			title: 'Comet',
			subtitle: 'Spell · AoE · Cold · Repeatable',
			body: [expect.stringMatching(/^Call down a mass of ice/) as string, 'From level 12 to 64'],
			note: undefined
		});
		const icon = card.querySelector<HTMLImageElement>('.art img');
		expect(icon?.getAttribute('src')).toMatch(/gem-icons\/4k-sorceresscomet\.webp$/);
		expect(icon && getComputedStyle(icon).transform).toBe('none');
		expect(card.querySelector('.art')?.getBoundingClientRect()).toMatchObject({
			width: 48,
			height: 48
		});
		expect(card.getBoundingClientRect().width).toBe(320);
	});

	it('gives a support and a lineage support their tags without their kind, their disc cut to a square', () => {
		for (const [id, tags] of [
			[BRUTALITY_ID, 'Physical'],
			[AMANAMUS_TITHE_ID, 'Minion · Persistent']
		] as const) {
			const card = cardOf(gemOf(id), { listedAs: 'support' });

			expect(partsOf(card).subtitle).toBe(tags);
			const icon = card.querySelector<HTMLImageElement>('.art img');
			expect(icon && new DOMMatrix(getComputedStyle(icon).transform).a).toBeCloseTo(Math.SQRT2, 3);
		}
	});

	it('says « New at level 30 » for a gem that comes at the level', () => {
		const card = cardOf(
			gemOf(BRUTALITY_ID, { held: { since: { kind: 'comesAtLevel' }, until: 70 } })
		);

		expect(card.querySelector('.levels')?.textContent).toBe('New at level 30, until 70');
	});

	it("says a gem the game data don't know by its place in the file, its sticky note and the version", () => {
		for (const [listedAs, kind] of [
			['skill', 'Skill gem'],
			['support', 'Support gem']
		] as const) {
			const card = cardOf(gemOf('Metadata/Items/Gems/SupportGemOfAnotherVersion'), { listedAs });

			expect(partsOf(card)).toEqual({
				title: 'SupportGemOfAnotherVersion',
				subtitle: kind,
				body: ['Not in the game data of 0.5.5', 'From the start'],
				note: undefined
			});
			expect(card.querySelector('.art .warning-mark')?.getAttribute('title')).toBe(
				'Not in the game data of 0.5.5'
			);
		}
	});

	it('says a gem not looked up yet by its name and its levels, without a subtitle nor an art', () => {
		const card = cardOf({
			...gemOf(COMET_ID),
			name: 'SkillGemComet',
			gem: 'not-looked-up',
			icon: undefined
		});

		expect(partsOf(card)).toEqual({
			title: 'SkillGemComet',
			subtitle: undefined,
			body: ['From the start'],
			note: undefined
		});
		expect(card.querySelector('.art')).toBeNull();
	});

	it('gives the note of the author with its markup under « From the author », in the shade of the head', () => {
		const note: MarkupText = {
			pieces: [
				{ kind: 'text', text: 'Swap at ', style: PLAIN },
				{ kind: 'text', text: '40', style: { ...PLAIN, isBold: true } }
			],
			isCut: false
		};
		const card = cardOf(gemOf(COMET_ID, { note }));

		expect(partsOf(card).note).toBe('Swap at 40');
		expect(card.querySelector('.from-the-author')?.textContent.trim()).toBe('From the author');
		expect(card.querySelector('.note .bold')?.textContent).toBe('40');
		const shade = (selector: string) =>
			getComputedStyle(card.querySelector(selector) ?? card).backgroundColor;
		expect(shade('.note')).toBe(shade('.head'));
		expect(shade('.body')).not.toBe(shade('.head'));
	});

	it('gives a subtitle cut by its ellipsis its whole words as its tooltip, none when it fits', () => {
		const cut = cardOf(gemOf('Metadata/Items/Gem/SkillGemAncestralCry'));
		const subtitle = cut.querySelector<HTMLElement>('.subtitle');
		expect(subtitle?.title).toBe(subtitle?.textContent);
		expect(subtitle?.title).toMatch(/^Warcry · Attack · Buff/);

		const fits = cardOf(gemOf(BRUTALITY_ID), { listedAs: 'support' });
		expect(fits.querySelector('.subtitle')?.hasAttribute('title')).toBe(false);
	});

	it('lets the tree show through it, at 10 %, and hides the rows under it', () => {
		const headShadeOf = (card: HTMLElement) =>
			getComputedStyle(card.querySelector('.head') ?? card).backgroundColor;

		expect(headShadeOf(cardOf(gemOf(COMET_ID), { over: 'tree' }))).toMatch(/ 0\.9\)$/);
		expect(headShadeOf(cardOf(gemOf(COMET_ID), { over: 'rows' }))).not.toContain('/');
	});
});
