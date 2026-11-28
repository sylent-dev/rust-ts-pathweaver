// The level band in a real browser: the level shown, ◀ and ▶ with the markers they go to,
// « N changes », the track and its markers, a click on it, the keys, and a snapshot.

import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import type { OpenedBuild } from '#lib/core.ts';
import { openBuilds } from '#lib/page/open-builds.svelte.ts';
import { openedBuild } from '#lib/page/opened-build.test-helper.ts';
import { hearKey } from '#lib/page/page-events.ts';
import LevelBand from './LevelBand.svelte';

let shown: ReturnType<typeof mount> | undefined;

afterEach(() => {
	if (shown !== undefined) {
		void unmount(shown);
		shown = undefined;
	}
	for (const build of openBuilds.all) {
		openBuilds.close(build.contentKey);
	}
});

/** A guide of the maps, from 65 to 100, that changes at 70 (passives alone), 80 and 90. */
const guideOfTheMaps: OpenedBuild = {
	...openedBuild('Maps'),
	levels: {
		lowest: 65,
		highest: 100,
		markers: [80, 90],
		counts: [
			{ level: 70, changes: 1 },
			{ level: 80, changes: 3 },
			{ level: 90, changes: 1 }
		],
		isSnapshot: false
	}
};

/** The band of a build opened and shown, at 960 pixels as the narrowest page. */
async function band(build: OpenedBuild): Promise<HTMLElement> {
	await page.viewport(960, 400);
	openBuilds.open(build);
	shown = mount(LevelBand, { target: document.body, props: { build } });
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
	it('opens at the highest level, ◀ at the last marker, « 0 changes », no marker after', async () => {
		const element = await band(guideOfTheMaps);

		expect(words(element)).toEqual(['Level 100', '90', '0 changes', '–', '65', '100']);
		expect(page.getByRole('button', { name: 'Next marker' }).query()).toBeNull();
		await expect
			.element(page.getByRole('button', { name: 'No marker after this level' }))
			.toBeDisabled();
		expect(cursor().getAttribute('aria-valuenow')).toBe('100');
	});

	it('goes to the marker before with ◀, says what changes there, and puts the focus on the cursor', async () => {
		const element = await band(guideOfTheMaps);

		await page.getByRole('button', { name: 'Previous marker, level 90' }).click();
		await page.getByRole('button', { name: 'Previous marker, level 80' }).click();

		expect([openBuilds.level, words(element).slice(0, 4)]).toEqual([
			80,
			['Level 80', '–', '3 changes', '90']
		]);
		expect(document.activeElement).toBe(cursor());
	});

	it('counts the changes of a level where the build only takes passives, which is no marker', async () => {
		const element = await band(guideOfTheMaps);

		openBuilds.showLevel(70);
		flushSync();

		expect(words(element).slice(0, 4)).toEqual(['Level 70', '–', '1 change', '80']);
	});

	it('shows the level under a click on the track, the focus on the cursor', async () => {
		await band(guideOfTheMaps);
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
		await band(guideOfTheMaps);
		const track = document.querySelector<HTMLElement>('.track');
		const lefts = [...document.querySelectorAll<HTMLElement>('.track .marker')].map(
			(marker) => marker.offsetLeft
		);
		const width = track?.clientWidth ?? 0;

		expect(lefts).toEqual([Math.round((width * 15) / 35), Math.round((width * 25) / 35)]);
	});

	it('goes from marker to marker with ← and →, heard by the page', async () => {
		const element = await band(guideOfTheMaps);

		hearKey(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
		hearKey(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
		hearKey(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
		flushSync();

		expect(words(element)[0]).toBe('Level 90');
	});

	it('says a snapshot over its track, ◀ and ▶ alone and greyed, without « N changes »', async () => {
		const element = await band({
			...openedBuild('Ninja'),
			levels: { lowest: 1, highest: 100, markers: [], counts: [], isSnapshot: true }
		});

		expect(words(element)).toEqual([
			'Level 100',
			'–',
			'–',
			'A snapshot: the same at every level',
			'1',
			'100'
		]);
		await expect
			.element(page.getByRole('button', { name: 'No marker before this level' }))
			.toBeDisabled();
	});
});
