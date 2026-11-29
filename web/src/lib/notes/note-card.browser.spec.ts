// The card of a note of the author in a real browser: what carries it, its place in the weak
// grey, the notes under « From the author », the whole card in the darker shade of the body.

import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import type { MarkupText } from '#lib/core.ts';
import { plainText } from '#lib/markup/plain-text.test-helper.ts';
import '#lib/style/base.css';
import '#lib/style/tokens.css';
import NoteCard from './NoteCard.svelte';

const NOTE = plainText('Swap at 40');

let mountedCard: ReturnType<typeof mount> | undefined;

afterEach(() => {
	if (mountedCard !== undefined) {
		void unmount(mountedCard);
		mountedCard = undefined;
	}
	document.body.replaceChildren();
});

/**
 * The card of these notes on this gem, at this place, `moreNotes` after them, over rows, alone on
 * the page.
 */
function cardOf(
	carrierName: string,
	place?: string,
	notes: readonly MarkupText[] = [NOTE],
	moreNotes = 0
): HTMLElement {
	const target = document.createElement('div');
	document.body.append(target);
	mountedCard = mount(NoteCard, {
		target,
		props: { card: { carrierName, place, notes, moreNotes, over: 'rows' } }
	});
	flushSync();
	const card = target.querySelector<HTMLElement>('.hover-card');
	if (card === null) throw new Error('no card');
	return card;
}

/** The colour of a token of the style, as the browser computes it. */
function tokenColour(token: string): string {
	const probe = document.createElement('div');
	probe.style.color = `var(${token})`;
	document.body.append(probe);
	const colour = getComputedStyle(probe).color;
	probe.remove();
	return colour;
}

/** The background of a part of the card. */
const shadeOf = (card: HTMLElement, selector: string): string =>
	getComputedStyle(card.querySelector(selector) ?? card).backgroundColor;

describe('the card of a note', () => {
	it('names what carries the note, its place first in the weak grey, then the note under « From the author »', () => {
		const card = cardOf('Brutality I', 'Boneshatter');

		expect(card.querySelector('.title-words')?.textContent).toBe('Boneshatter · Brutality I');
		const place = card.querySelector('.place');
		expect(place && getComputedStyle(place).color).toBe(tokenColour('--on-band-weak'));
		expect(card.querySelector('.from-the-author')?.textContent.trim()).toBe('From the author');
		expect(card.querySelector('.note .author-text')?.textContent).toBe('Swap at 40');
		expect(card.querySelector('.art')).toBeNull();
		expect(card.querySelector('.body')).toBeNull();
	});

	it('shows the notes of a gem set with several in the order of the file, a line between two', () => {
		const card = cardOf('Spark', undefined, [plainText('Main skill'), plainText('Swap at 40')]);

		const texts = [...card.querySelectorAll('.note-text')];
		expect(texts.map((text) => text.textContent)).toEqual(['Main skill', 'Swap at 40']);
		expect(card.querySelectorAll('.from-the-author')).toHaveLength(1);
		const [first, second] = texts.map((text) => getComputedStyle(text));
		expect([first?.borderTopWidth, second?.borderTopWidth]).toEqual(['0px', '1px']);
		expect(second?.borderTopColor).toBe(tokenColour('--card-rule'));
	});

	it('counts the notes the core never sent under the others, in the weak grey, nothing without', () => {
		const card = cardOf('Spark', undefined, [NOTE], 1900);

		const more = card.querySelector('.note .more-notes');
		expect(more?.textContent).toBe('and 1,900 more notes');
		expect(more && getComputedStyle(more).color).toBe(tokenColour('--on-band-weak'));
		expect(cardOf('Spark', undefined, [NOTE], 1).querySelector('.more-notes')?.textContent).toBe(
			'and 1 more note'
		);
		expect(cardOf('Spark').querySelector('.more-notes')).toBeNull();
	});

	it('keeps the words of a name or a place turned around by a stranger inside them', () => {
		const card = cardOf('Brutality I', 'Bone\u202eshatter');

		const isolated = [...card.querySelectorAll('.title-words bdi')].map((part) => part.textContent);
		expect(isolated).toEqual(['Bone\u202eshatter', 'Brutality I']);
	});

	it('names what carries it alone without a place', () => {
		expect(cardOf('Boneshatter').querySelector('.title-words')?.textContent).toBe('Boneshatter');
	});

	it('is in the darker shade of the body whole, 12 pixels over its title and between it and the note', () => {
		const card = cardOf('Brutality I', 'Boneshatter');

		expect(shadeOf(card, '.head')).toBe(tokenColour('--card-body'));
		expect(shadeOf(card, '.note')).toBe(shadeOf(card, '.head'));
		const head = card.querySelector('.head');
		const note = card.querySelector('.note');
		expect(head && getComputedStyle(head).paddingTop).toBe('12px');
		expect(note && getComputedStyle(note).paddingTop).toBe('12px');
	});
});
