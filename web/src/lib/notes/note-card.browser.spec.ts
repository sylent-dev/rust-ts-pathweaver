// The card of a note of the author in a real browser: what carries it, its place in the weak
// grey, the note under « From the author », the whole card in the darker shade of the body.

import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import type { MarkupText } from '#lib/core.ts';
import '#lib/style/base.css';
import '#lib/style/tokens.css';
import NoteCard from './NoteCard.svelte';

const NOTE: MarkupText = {
	pieces: [
		{
			kind: 'text',
			text: 'Swap at 40',
			style: {
				isBold: false,
				isItalic: false,
				isUnderlined: false,
				size: undefined,
				colour: undefined
			}
		}
	],
	isCut: false
};

let mountedCard: ReturnType<typeof mount> | undefined;

afterEach(() => {
	if (mountedCard !== undefined) {
		void unmount(mountedCard);
		mountedCard = undefined;
	}
	document.body.replaceChildren();
});

/** The card of a note on this gem, at this place, over rows, alone on the page. */
function cardOf(carrierName: string, place?: string): HTMLElement {
	const target = document.createElement('div');
	document.body.append(target);
	mountedCard = mount(NoteCard, {
		target,
		props: { card: { carrierName, place, note: NOTE, over: 'rows' } }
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
