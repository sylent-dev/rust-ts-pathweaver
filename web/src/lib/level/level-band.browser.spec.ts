// The level band in a real browser: the level shown, ◀ and ▶ with the markers they go to,
// « N changes », the track and its markers, a click on it, the keys, and a snapshot.

import { flushSync } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import type { LevelChangeCount, ReadBuild } from '#lib/core.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { openBuilds } from '#lib/page/open-builds.svelte.ts';
import { keptInTests, openedBuild } from '#lib/page/opened-build.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import { hearKey } from '#lib/page/page-events.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import '#lib/style/tokens.css';
import '#lib/style/base.css';
import LevelBand from './LevelBand.svelte';

afterEach(async () => {
	unmountEveryComponent();
	await resetPageState();
});

/**
 * A guide of the maps, from 65 to 100, that changes at 70 (passives alone), 80 and 90, counted the
 * same from the file and along the tree, but at 70 where it gives these counts.
 */
function guideOfTheMaps(changeCountAt70AlongTheTree = 1): ReadBuild {
	const changeCounts = (changeCountAt70: number): LevelChangeCount[] => [
		{ level: 70, changeCount: changeCountAt70 },
		{ level: 80, changeCount: 3 },
		{ level: 90, changeCount: 1 }
	];
	return {
		...openedBuild('Maps'),
		levels: {
			lowest: 65,
			highest: 100,
			markers: [80, 90],
			changeCounts: changeCounts(1),
			isSnapshot: false
		},
		kept: keptInTests({
			changeCountsAlongTheTree: () => ({ counts: changeCounts(changeCountAt70AlongTheTree) })
		})
	};
}

/** The band of a build opened and shown, at 960 pixels as the narrowest page. */
async function band(build: ReadBuild): Promise<HTMLElement> {
	await page.viewport(960, 400);
	openBuilds.open(build);
	mountForTest(LevelBand, { target: document.body, props: { build } });
	flushSync();
	const element = document.querySelector<HTMLElement>('.band');
	if (element === null) {
		throw new Error('no band');
	}
	return element;
}

/** What the band says, block by block: the level, the column, the ends of the track. */
function words(element: HTMLElement): string[] {
	return [...element.querySelectorAll('.now, .block, .end, .note')].map((block) =>
		block.textContent.replaceAll(/\s+/g, ' ').trim()
	);
}

/** The cursor of the level, the slider of a screen reader. */
function cursor(): HTMLElement {
	return page.getByRole('slider', { name: 'Level' }).element() as HTMLElement;
}

describe('the level band', () => {
	it('opens at the highest level, ◀ at the last marker, « 0 changes », ▶ at its end', async () => {
		const element = await band(guideOfTheMaps());

		expect(words(element)).toEqual(['Level 100', '90', '0 changes', '–', '65', '100']);
		expect(page.getByRole('button', { name: 'Next marker' }).query()).toBeNull();
		await expect
			.element(page.getByRole('button', { name: 'Already at the highest level' }))
			.toBeDisabled();
		expect(cursor().getAttribute('aria-valuenow')).toBe('100');
	});

	it('goes to the marker before with ◀, says what changes there, and puts the focus on the cursor', async () => {
		const element = await band(guideOfTheMaps());

		await page.getByRole('button', { name: 'Previous marker, level 90' }).click();
		await page.getByRole('button', { name: 'Previous marker, level 80' }).click();

		expect([openBuilds.level, words(element).slice(0, 4)]).toEqual([
			80,
			['Level 80', '65', '3 changes', '90']
		]);
		expect(document.activeElement).toBe(cursor());
	});

	it('goes past the first marker to the lowest level with ◀, and past the last to the highest with ▶', async () => {
		const element = await band(guideOfTheMaps());
		openBuilds.showLevel(80);
		flushSync();

		await page.getByRole('button', { name: 'Lowest level, level 65' }).click();
		expect([openBuilds.level, words(element).slice(0, 4)]).toEqual([
			65,
			['Level 65', '–', '0 changes', '80']
		]);
		await expect
			.element(page.getByRole('button', { name: 'Already at the lowest level' }))
			.toBeDisabled();

		openBuilds.showLevel(95);
		flushSync();
		await page.getByRole('button', { name: 'Highest level, level 100' }).click();
		expect(openBuilds.level).toBe(100);
		expect(document.activeElement).toBe(cursor());
	});

	it('counts the changes of a level where the build only takes passives, which is no marker', async () => {
		const element = await band(guideOfTheMaps());

		openBuilds.showLevel(70);
		flushSync();

		expect(words(element).slice(0, 4)).toEqual(['Level 70', '65', '1 change', '80']);
	});

	it('counts the changes of the file until the tree of the game data is there, then the passives of the ascendancy apart', async () => {
		// The first test of the file to load them, after the band: as a page opens a build.
		expect(pageGameData.state.kind).toBe('loading');
		// At 70, passives of every class and of the ascendancy, one change for the file alone.
		const element = await band(guideOfTheMaps(2));
		openBuilds.showLevel(70);
		flushSync();
		const beforeTheTree = words(element).slice(0, 4);

		await pageGameData.load();
		flushSync();

		expect([beforeTheTree, words(element).slice(0, 4)]).toEqual([
			['Level 70', '65', '1 change', '80'],
			['Level 70', '65', '2 changes', '80']
		]);
	});

	it('shows the level under a click on the track, the focus on the cursor', async () => {
		await band(guideOfTheMaps());
		const track = document.querySelector<HTMLElement>('.track');
		if (track === null) {
			throw new Error('no track');
		}

		// 40 % of the way from 65 to 100.
		await userEvent.click(track, { position: { x: track.clientWidth * 0.4, y: 40 } });

		expect([openBuilds.level, cursor().getAttribute('aria-valuenow')]).toEqual([79, '79']);
		expect(document.activeElement).toBe(cursor());
	});

	it('puts each marker on a whole pixel of the track, a level by its share of the levels', async () => {
		await band(guideOfTheMaps());
		const track = document.querySelector<HTMLElement>('.track');
		const lefts = [...document.querySelectorAll<HTMLElement>('.track .marker')].map(
			(marker) => marker.offsetLeft
		);
		const width = track?.clientWidth ?? 0;

		expect(lefts).toEqual([Math.round((width * 15) / 35), Math.round((width * 25) / 35)]);
	});

	it('goes from marker to marker with ← and →, heard by the page', async () => {
		const element = await band(guideOfTheMaps());

		hearKey(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
		hearKey(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
		hearKey(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
		flushSync();

		expect(words(element)[0]).toBe('Level 90');
	});

	it('says a snapshot over its track, ◀ and ▶ alone and greyed, without « N changes »', async () => {
		const element = await band({
			...openedBuild('Ninja'),
			levels: { lowest: 1, highest: 100, markers: [], changeCounts: [], isSnapshot: true }
		});

		expect(words(element)).toEqual([
			'Level 100',
			'–',
			'–',
			'A snapshot: the same at every level',
			'1',
			'100'
		]);
		const steps = page.getByRole('button', { name: 'A snapshot: the same at every level' });
		expect(steps.elements().map((step) => (step as HTMLButtonElement).disabled)).toEqual([
			true,
			true
		]);
		expect(page.getByRole('button', { name: 'Already at the lowest level' }).query()).toBeNull();
	});

	it('drags the cursor: lifted, its ghost where it was, the level counting in the box, the column faded', async () => {
		const element = await band(guideOfTheMaps());
		const track = trackOf(element);

		cursor().dispatchEvent(pointer('pointerdown', track, 1));
		cursor().dispatchEvent(pointer('pointermove', track, 0.4));
		flushSync();

		expect({
			box: words(element)[0],
			shown: openBuilds.level,
			slider: cursor().getAttribute('aria-valuenow'),
			lifted: cursor().classList.contains('is-dragged'),
			ghost: element.querySelector<HTMLElement>('.ghost')?.style.left,
			column: getComputedStyle(stepsOf(element)).opacity
		}).toEqual({
			box: 'Level 79',
			shown: 100,
			slider: '79',
			lifted: true,
			ghost: '100%',
			column: '0.35'
		});
	});

	it('shows the level the cursor is set down at, settling back, the ghost and the tail gone', async () => {
		const element = await band(guideOfTheMaps());
		const track = trackOf(element);

		cursor().dispatchEvent(pointer('pointerdown', track, 1));
		cursor().dispatchEvent(pointer('pointermove', track, 0.4));
		cursor().dispatchEvent(pointer('pointerup', track, 0.4));
		flushSync();

		expect({
			shown: openBuilds.level,
			box: words(element).slice(0, 4),
			landing: cursor().classList.contains('is-landing'),
			lifted: cursor().classList.contains('is-dragged'),
			drawn: element.querySelectorAll('.ghost, .tail').length,
			column: getComputedStyle(stepsOf(element)).opacity,
			focused: document.activeElement === cursor()
		}).toEqual({
			shown: 79,
			box: ['Level 79', '65', '0 changes', '80'],
			landing: true,
			lifted: false,
			drawn: 0,
			column: '1',
			focused: true
		});
	});

	it('draws a tail behind the dragged cursor, which shrinks back to it once it stops', async () => {
		const element = await band(guideOfTheMaps());
		const track = trackOf(element);

		cursor().dispatchEvent(pointer('pointerdown', track, 1));
		cursor().dispatchEvent(pointer('pointermove', track, 0.97));
		flushSync();
		const tail = element.querySelector<HTMLElement>('.tail');
		const moving = [tail?.dataset.towards, tail?.offsetWidth];

		await expect.poll(() => element.querySelector<HTMLElement>('.tail')?.style.width).toBe('0%');
		// One level back, 1/35 of the track: a tail three times as long.
		expect(moving).toEqual(['left', Math.round((track.clientWidth * 3) / 35)]);
	});

	it('fades the level at an end only while the lifted cursor covers it, measured at each level it steps to', async () => {
		const element = await band(guideOfTheMaps());
		const track = trackOf(element);
		const [lowest, highest] = element.querySelectorAll('.end');
		const faded = () => [lowest, highest].map((end) => end?.classList.contains('is-covered'));

		const atRest = faded();
		cursor().dispatchEvent(pointer('pointerdown', track, 1));
		flushSync();
		const liftedAtTheTop = faded();
		cursor().dispatchEvent(pointer('pointermove', track, 0));
		flushSync();
		const liftedAtTheBottom = faded();
		cursor().dispatchEvent(pointer('pointerup', track, 0));
		flushSync();

		expect([atRest, liftedAtTheTop, liftedAtTheBottom, faded()]).toEqual([
			[false, false],
			[false, true],
			[true, false],
			[false, false]
		]);
	});

	it('slides the cursor to the level ◀ goes to, and moves it at once with less motion', async () => {
		await band(guideOfTheMaps());
		const motions = () =>
			cursor()
				.getAnimations()
				.map((animation) =>
					animation instanceof CSSTransition ? animation.transitionProperty : 'other'
				);

		await page.getByRole('button', { name: 'Previous marker, level 90' }).click();
		const sliding = motions();
		await commands.setMotion('reduce');
		await page.getByRole('button', { name: 'Previous marker, level 80' }).click();

		expect([sliding, motions()]).toEqual([['left'], []]);
	});

	it('lets a drag cut short by the band leaving the page change no level', async () => {
		const element = await band(guideOfTheMaps());
		const track = trackOf(element);

		cursor().dispatchEvent(pointer('pointerdown', track, 1));
		cursor().dispatchEvent(pointer('pointermove', track, 0.4));
		flushSync();
		const isDragged = cursor().classList.contains('is-dragged');
		// A second finger opens another build, which the page shows instead.
		openBuilds.open(openedBuild('Other'));
		unmountEveryComponent();

		expect([isDragged, openBuilds.current?.contentKey, openBuilds.level]).toEqual([
			true,
			'Other',
			100
		]);
	});

	it('takes the cursor dragged with the mouse to the level where it is let go, the click of the release not on the track', async () => {
		const element = await band(guideOfTheMaps());
		const track = trackOf(element);

		// Heard as it bubbles: the click of the release stops at the cursor.
		let clicksOnTrack = 0;
		track.addEventListener('click', () => (clicksOnTrack += 1));

		await userEvent.dragAndDrop(cursor(), track, {
			targetPosition: { x: track.clientWidth * 0.4, y: 42 }
		});

		expect([openBuilds.level, clicksOnTrack]).toEqual([79, 0]);
	});

	it('draws the cursor in the accent, wider, when Tab reaches it, and white when a click does', async () => {
		const element = await band(guideOfTheMaps());
		const look = () => [
			getComputedStyle(cursor()).backgroundColor,
			cursor().offsetWidth,
			getComputedStyle(cursor()).outlineStyle
		];
		const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent');

		await userEvent.click(trackOf(element), { position: { x: 10, y: 40 } });
		const clicked = look();
		// From the cursor, back to ◀ and forth again to the cursor.
		await userEvent.tab({ shift: true });
		await userEvent.tab();

		expect(document.activeElement).toBe(cursor());
		expect([clicked, look()]).toEqual([
			[getComputedStyle(element).color, 4, 'none'],
			[hexToRgb(accent), 6, 'none']
		]);
	});
});

/** The track of a band. */
function trackOf(element: HTMLElement): HTMLElement {
	const track = element.querySelector<HTMLElement>('.track');
	if (track === null) {
		throw new Error('no track');
	}
	return track;
}

/** The column of ◀, « N changes » and ▶ of a band. */
function stepsOf(element: HTMLElement): HTMLElement {
	const steps = element.querySelector<HTMLElement>('.steps');
	if (steps === null) {
		throw new Error('no column');
	}
	return steps;
}

/** A pointer event of the mouse at a point of the track, from 0 at its left end to 1 at its right end. */
function pointer(type: string, track: HTMLElement, ratio: number): PointerEvent {
	const box = track.getBoundingClientRect();
	return new PointerEvent(type, {
		bubbles: true,
		cancelable: true,
		pointerId: 1,
		pointerType: 'mouse',
		button: 0,
		clientX: box.left + box.width * ratio,
		clientY: box.top + 42
	});
}

/** A colour written `#rrggbb` as the browser computes it, `rgb(r, g, b)`. */
function hexToRgb(hex: string): string {
	const [red, green, blue] = [1, 3, 5].map((start) =>
		Number.parseInt(hex.trim().slice(start, start + 2), 16)
	);
	return `rgb(${red}, ${green}, ${blue})`;
}
