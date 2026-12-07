// The card of a hinted slot in a real browser, on the game data of the page: the item, its kind
// and base, the implicits, the stats and the options of a unique, what the data lack, the slot
// and the levels of the hint, the note of its author.

import { flushSync } from 'svelte';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { HintedItem, MarkupText, ShownCellHint } from '#lib/core.ts';
import { loadCore } from '#lib/core.ts';
import { plainText } from '#lib/markup/plain-text.test-helper.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import '#lib/style/base.css';
import '#lib/style/tokens.css';
import SlotCard from './SlotCard.svelte';

beforeAll(async () => {
	await loadCore();
	await pageGameData.load();
});

afterEach(() => {
	unmountEveryComponent();
	document.body.replaceChildren();
});

/** A hint of an item on its slot, held from level 16 to the last level. */
function hintOf(slot: string, item: HintedItem, noteUnderItem?: MarkupText): ShownCellHint {
	return {
		onSlot: { slot, item },
		noteUnderItem,
		held: { since: { kind: 'level', level: 16 }, until: undefined }
	};
}

/** The card of a hint on a slot at level 30, alone on the page. */
function cardOf(hint: ShownCellHint, slot = hint.onSlot.slot): HTMLElement {
	const target = document.createElement('div');
	document.body.append(target);
	mountForTest(SlotCard, { target, props: { card: { hint, slot, level: 30, over: 'tree' } } });
	flushSync();
	const card = target.querySelector<HTMLElement>('.hover-card');
	if (card === null) throw new Error('no card');
	return card;
}

/**
 * The words of each part of a card: its head, the lines, the heads of the options and the
 * paragraphs of its body, its note.
 */
function partsOf(card: HTMLElement) {
	const words = (selector: string) => card.querySelector(selector)?.textContent.trim();
	const allWords = (selector: string) =>
		[...card.querySelectorAll(selector)].map((element) => element.textContent.trim());
	return {
		title: words('.title-words'),
		subtitle: words('.subtitle'),
		implicits: allWords('.body .implicits li'),
		stats: allWords('.body > .explicits li'),
		choices: allWords('.choice-head'),
		paragraphs: allWords('.body > p'),
		note: words('.note .author-text')
	};
}

const colourOf = (element: Element | null) => element && getComputedStyle(element).color;

/** The gold of a unique, as the style of a card gives it. */
function goldIn(card: HTMLElement): string | null {
	const gold = document.createElement('span');
	gold.style.color = 'var(--unique)';
	card.append(gold);
	return colourOf(gold);
}

describe('the card of a hinted slot', () => {
	it('says a unique: its name in gold, its kind and base, its stats, its slot and levels, its note', () => {
		const card = cardOf(
			hintOf('Gloves1', { kind: 'unique', name: "Maligaro's Virtuosity" }, plainText('Crit first'))
		);

		expect(partsOf(card)).toEqual({
			title: "Maligaro's Virtuosity",
			subtitle: 'Unique gloves · Fine Bracers',
			implicits: [],
			choices: [],
			stats: [
				'(60-80)% increased Evasion Rating',
				'(20-30)% increased Critical Hit Chance',
				'5% increased Attack Speed',
				'+(10-20) to Dexterity',
				'Your Critical Hit Chance cannot be Rerolled',
				'Your Critical Damage Bonus is 250%'
			],
			paragraphs: ['Gloves · From level 16'],
			note: 'Crit first'
		});
		expect(colourOf(card.querySelector('.title-words'))).toBe(goldIn(card));
		expect(card.querySelector('.art')).toBeNull();
	});

	it('gives the options of a unique of choices as chips of their names, their lines in their tooltips', () => {
		const card = cardOf(hintOf('Belt1', { kind: 'unique', name: 'Mageblood' }));

		expect(partsOf(card)).toMatchObject({
			implicits: ['Has (1-3) Charm Slot', '20% of Flask Recovery applied Instantly'],
			stats: [
				"All Mage's Legacies have (25-50)% increased effect per duplicate Mage's Legacy you have"
			],
			choices: ['4 of these 14'],
			paragraphs: ['Belt · From level 16']
		});
		const chips = [...card.querySelectorAll('.chip')];
		expect(chips).toHaveLength(14);
		expect(chips.slice(0, 2).map((chip) => [chip.textContent, chip.getAttribute('title')])).toEqual(
			[
				['Legacy of Amethyst', 'Legacy of Amethyst'],
				['Legacy of Basalt', 'Legacy of Basalt']
			]
		);
		expect(getComputedStyle(card.querySelector('.choice') ?? card).borderTopWidth).toBe('1px');
	});

	it('gives a chip the lines of its option, under « One of these », the line of the implicits alone above it', () => {
		const card = cardOf(hintOf('Charm1', { kind: 'unique', name: 'Rite of Passage' }));

		expect(partsOf(card)).toMatchObject({
			implicits: ['Used when you kill a Rare or Unique enemy'],
			stats: [],
			choices: ['One of these 9'],
			paragraphs: ['Charm · From level 16']
		});
		expect(card.querySelector('.chip')?.getAttribute('title')).toBe(
			'Possessed by Spirit Of The Owl for (10-20) seconds on use'
		);
		expect(getComputedStyle(card.querySelector('.choice') ?? card).borderTopWidth).toBe('0px');
	});

	it('says a unique Path of Building lacks: its kind without a base, its stats missing', () => {
		const card = cardOf(hintOf('Gloves1', { kind: 'unique', name: 'Grip of Kulemak' }));

		expect(partsOf(card)).toMatchObject({
			subtitle: expect.stringMatching(/^Unique [a-z ]+$/) as string,
			stats: [],
			paragraphs: ['Its stats are not in the data yet', 'Gloves · From level 16']
		});
	});

	it('says a base by its item class, and the drawn slot of its cell', () => {
		// A charm of `Trinket1`, as Maxroll writes it, drawn among the charms.
		const card = cardOf(hintOf('Trinket1', { kind: 'named', name: 'Thawing Charm' }), 'Charm1');

		expect(partsOf(card)).toEqual({
			title: 'Thawing Charm',
			subtitle: 'Charm',
			implicits: [],
			stats: [],
			choices: [],
			paragraphs: ['Charm · From level 16'],
			note: undefined
		});
		expect(colourOf(card.querySelector('.title-words'))).toBe(colourOf(card));
	});

	it("says by its slot a unique the game data don't know, a free text and a hint without text", () => {
		const parts = [
			hintOf('Ring2', { kind: 'unique', name: 'Ashen Covenant' }),
			hintOf('Belt1', { kind: 'named', name: 'Any Belt' }),
			hintOf('Helm1', { kind: 'unnamed' })
		].map((hint) => partsOf(cardOf(hint)));

		expect(
			parts.map(({ title, subtitle, paragraphs }) => ({ title, subtitle, paragraphs }))
		).toEqual([
			{
				title: 'Ashen Covenant',
				subtitle: 'Ring',
				paragraphs: ['Not in the game data of 0.5.5', 'From level 16']
			},
			{ title: 'Any Belt', subtitle: 'Belt', paragraphs: ['From level 16'] },
			{ title: 'A hint without text', subtitle: 'Helmet', paragraphs: ['From level 16'] }
		]);
	});

	it("writes in gold the name of a unique the game data don't know, as its hint says it", () => {
		const card = cardOf(hintOf('Ring2', { kind: 'unique', name: 'Ashen Covenant' }));

		expect(colourOf(card.querySelector('.title-words'))).toBe(goldIn(card));
	});
});
