// What a hinted slot holds in a real browser: the image, the words or the grey sticky note of a
// free text, the name and the yellow sticky note « ? » of an unknown unique, by the room of its box.

import { flushSync } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { GAME_VERSION, itemImageFolder } from '#lib/game-data/format.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import '#lib/style/tokens.css';
import ItemInSlot from './ItemInSlot.svelte';
import type { SlotContent } from './slot-content.ts';

afterEach(() => {
	unmountEveryComponent();
	document.body.replaceChildren();
});

/** A box of a slot, 48 pixels square, holding this content, with room for its words or not. */
async function boxHolding(
	content: SlotContent | undefined,
	room: 'words' | 'mark',
	explainsTheNote = false
): Promise<HTMLElement> {
	await pageGameData.load();
	const target = document.createElement('div');
	target.style.cssText = 'width: 48px; height: 48px';
	document.body.append(target);
	mountForTest(ItemInSlot, { target, props: { content, room, explainsTheNote } });
	flushSync();
	return target;
}

/** What a box shows, as the page writes it: an image by its text, a mark by its kind. */
function shown(box: HTMLElement): string[] {
	return [...box.querySelectorAll('img, .words, .warning-mark, .free-note')].map((element) => {
		if (element instanceof HTMLImageElement) {
			return `image ${element.alt}`;
		}
		if (element.classList.contains('words')) {
			return `words ${element.textContent}`;
		}
		return element.classList.contains('warning-mark') ? 'note ?' : 'grey note';
	});
}

describe('what a hinted slot holds', () => {
	it('is the image of its item, in either room, inside its box', async () => {
		const image: SlotContent = {
			kind: 'image',
			address: `/${itemImageFolder(GAME_VERSION)}/weapons-twohandweapons-bows-uniques-widowhail.webp`,
			name: 'Widowhail'
		};
		const box = await boxHolding(image, 'words');
		expect(shown(box)).toEqual(['image Widowhail']);
		expect(shown(await boxHolding(image, 'mark'))).toEqual(['image Widowhail']);
		const drawn = box.querySelector('img')?.getBoundingClientRect();
		expect([drawn?.width, drawn?.height]).toEqual([48, 48]);
	});

	it('is the words of a free text where they fit, else the grey sticky note', async () => {
		const freeText: SlotContent = { kind: 'free-text', words: 'Any Belt' };
		expect([
			shown(await boxHolding(freeText, 'words')),
			shown(await boxHolding(freeText, 'mark')),
			shown(await boxHolding({ kind: 'free-text', words: undefined }, 'words'))
		]).toEqual([['words Any Belt'], ['grey note'], ['grey note']]);
	});

	it('says what the grey sticky note is in its tooltip where it explains it, else nothing', async () => {
		const noteTitle = async (words: string | undefined, explainsTheNote: boolean) =>
			(await boxHolding({ kind: 'free-text', words }, 'mark', explainsTheNote))
				.querySelector('.note')
				?.getAttribute('title') ?? null;
		expect([
			await noteTitle('Any Belt', true),
			await noteTitle(undefined, true),
			await noteTitle('Any Belt', false)
		]).toEqual(['A text of the author, not an item of the game', 'A hint without text', null]);
	});

	it('is the name of an unknown unique with « ? » at its corner, or « ? » alone', async () => {
		const unknown: SlotContent = {
			kind: 'unknown',
			name: 'Widowhail of 0.6',
			gameDataVersion: '0.4.0'
		};
		const box = await boxHolding(unknown, 'words');
		expect(shown(box)).toEqual(['words Widowhail of 0.6', 'note ?']);
		expect(box.querySelector('.warning-mark')?.getAttribute('title')).toBe(
			'Not in the game data of 0.4.0'
		);
		const mark = box.querySelector('.warning-mark')?.getBoundingClientRect();
		const { top, right } = box.getBoundingClientRect();
		// Pinned over the top right corner of the box.
		expect([
			(mark?.top ?? 0) < top && top < (mark?.bottom ?? 0),
			(mark?.left ?? 0) < right && right < (mark?.right ?? 0)
		]).toEqual([true, true]);
		expect(shown(await boxHolding(unknown, 'mark'))).toEqual(['note ?']);
	});

	it('is nothing while the game data load', async () => {
		expect((await boxHolding(undefined, 'words')).querySelector('.item')).toBeNull();
	});
});
