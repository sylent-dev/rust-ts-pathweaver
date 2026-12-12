// The panel of the passive tree on the page of a build, in a real browser: the tree of the game
// drawn in the Overview, beside the right column, and alone on the Tree tab, its controls over it.

import { flushSync } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { commands, page } from 'vitest/browser';
import BuildTabPanel from '#lib/build/BuildTabPanel.svelte';
import type { KeptTree, TreeAtLevel } from '#lib/core.ts';
import { plainText } from '#lib/markup/plain-text.test-helper.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { shownTab } from '#lib/page/build-tab.svelte.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { openBuilds } from '#lib/page/open-builds.svelte.ts';
import { keptInTests, noPassiveAt, openedBuild } from '#lib/page/opened-build.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import { shownWeaponSet } from '#lib/page/weapon-set.svelte.ts';
import { pixelAt } from './tree.test-helper.ts';
import { BOTTOM_BAR_PIXELS } from './TreeControls.svelte';
import { type CanvasPlace, placeOnCanvas, viewFitting } from './tree-view.ts';
import '#lib/style/tokens.css';
import '#lib/style/base.css';

afterEach(async () => {
	unmountEveryComponent();
	await resetPageState();
	document.body.replaceChildren();
});

/**
 * The panel of the tabs of the build shown, which follows the build shown as the page gives it,
 * in a page of 960 pixels, this build open and the game data loaded.
 */
async function panelOf(build = openedBuild('a build')): Promise<HTMLElement> {
	await page.viewport(960, 800);
	await pageGameData.load();
	openBuilds.open(build);
	const target = document.createElement('div');
	target.style.cssText = 'position: absolute; left: 0; top: 0; width: 960px;';
	document.body.append(target);
	mountForTest(BuildTabPanel, {
		target,
		props: {
			id: 'panel',
			get build() {
				const shown = openBuilds.current;
				if (shown === undefined) {
					throw new Error('no build shown');
				}
				return shown;
			}
		}
	});
	flushSync();
	return target;
}

/** The canvas of the tree in the panel. */
function canvasIn(panel: HTMLElement): HTMLCanvasElement {
	const canvas = panel.querySelector('canvas');
	if (canvas === null) {
		throw new Error('no canvas of the tree');
	}
	return canvas;
}

/**
 * How far from each edge of a canvas what it holds starts, in pixels: left, top, right, bottom;
 * none for a canvas that holds nothing.
 */
function marginsOf(canvas: HTMLCanvasElement): number[] | undefined {
	const { width, height } = canvas;
	const pixels = canvas.getContext('2d')?.getImageData(0, 0, width, height).data;
	let [left, top, right, bottom] = [width, height, -1, -1];
	for (let y = 0; y < height; y += 1) {
		for (let x = 0; x < width; x += 1) {
			if ((pixels?.[(y * width + x) * 4 + 3] ?? 0) > 0) {
				[left, top, right, bottom] = [
					Math.min(left, x),
					Math.min(top, y),
					Math.max(right, x),
					Math.max(bottom, y)
				];
			}
		}
	}
	return right < 0
		? undefined
		: [left, top, width - 1 - right, height - 1 - bottom].map(
				(margin) => margin / devicePixelRatio
			);
}

/**
 * Which side of the room above the bar of its canvas the tree drawn is fitted by: its passives 40
 * pixels from two opposite edges of the room, give or take their radius, and farther from the two
 * others; none when it is cut, off the middle of the room, or not drawn.
 */
function fittedBy(canvas: HTMLCanvasElement): 'its width' | 'its height' | undefined {
	const [left = 0, top = 0, right = 0, bottomOfTheCanvas = 0] = marginsOf(canvas) ?? [];
	const bottom = bottomOfTheCanvas - BOTTOM_BAR_PIXELS;
	const isFitted = (margin: number): boolean => margin >= 20 && margin <= 45;
	if (isFitted(left) && isFitted(right) && top > 45 && bottom > 45) {
		return 'its width';
	}
	if (isFitted(top) && isFitted(bottom) && left > 45 && right > 45) {
		return 'its height';
	}
	return undefined;
}

/**
 * The red, green and blue of a colour the browser computed from a mix (`color(srgb r g b / a)`),
 * from 0 to 255, and its opacity from 0 to 1; none for another form.
 */
function channelsOf(computedColour: string): number[] | undefined {
	const channels = /^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+) \/ ([\d.]+)\)$/.exec(computedColour);
	if (channels === null) {
		return undefined;
	}
	const [red, green, blue, opacity] = channels.slice(1).map(Number);
	return [...[red, green, blue].map((channel) => Math.round((channel ?? 0) * 255)), opacity];
}

/** The red, green and blue of a colour written `#rrggbb`, from 0 to 255. */
function channelsOfHex(hexColour: string): number[] {
	return [1, 3, 5].map((start) => Number.parseInt(hexColour.trim().slice(start, start + 2), 16));
}

/** The card of a passive pinned beside it, open or closed. */
function pinnedCard(): HTMLElement | null {
	return document.querySelector<HTMLElement>('.pinned-card');
}

/**
 * The tree of the game in the panel of a build whose core says of every passive « Taken at level
 * 16 », with a note, fitted whole: its canvas, the passives and the levels the core is asked the
 * card of, where a passive of the tree is on the canvas, and the pointer moved over a place of
 * the canvas.
 */
async function treeWithPassiveCards() {
	const asked: [drawnPlace: number, level: number][] = [];
	const panel = await panelOf({
		...openedBuild('a build'),
		kept: keptInTests({
			passiveOnItsCard: (_tree, drawnPlace, level) => {
				asked.push([drawnPlace, level]);
				return {
					kind: 'takenSince',
					level: 16,
					authorNotes: { notes: [plainText('Take it early.')], more: 0 }
				};
			}
		})
	});
	const canvas = canvasIn(panel);
	// Sized to its box, once it has drawn the tree.
	await expect.poll(() => canvas.width).toBeGreaterThan(300);
	const { passives } = (await pageGameData.load()).passiveTree.drawn;
	const size = { widthPixels: canvas.clientWidth, heightPixels: canvas.clientHeight };
	const view = viewFitting(passives, size, BOTTOM_BAR_PIXELS);
	const box = canvas.getBoundingClientRect();
	/** The place among those drawn of the passive of these texts, and where it is on the canvas. */
	const placeOf = (textsId: string): CanvasPlace & { drawnPlace: number } => {
		const drawnPlace = passives.findIndex((passive) => passive.textsId === textsId);
		if (drawnPlace < 0) {
			throw new Error(`no passive ${textsId} in the tree of the game data`);
		}
		return { drawnPlace, ...placeOnCanvas(view, size, passives[drawnPlace] ?? { x: 0, y: 0 }) };
	};
	const hoverAt = ({ xPixels, yPixels }: CanvasPlace): void => {
		canvas.dispatchEvent(
			new PointerEvent('pointermove', {
				bubbles: true,
				pointerType: 'mouse',
				clientX: box.left + xPixels,
				clientY: box.top + yPixels
			})
		);
		flushSync();
	};
	return { canvas, asked, placeOf, hoverAt, size, box };
}

describe('the panel of the passive tree', () => {
	it('fits the whole tree of the game in the Overview, in the room the right column leaves', async () => {
		const panel = await panelOf();

		const canvas = canvasIn(panel);

		// 960 pixels less the 330 of the column: the line between the two has no width in the style.
		await expect.poll(() => [canvas.clientWidth, canvas.clientHeight]).toEqual([630, 640]);
		// The tree, about as high as wide (about 25,000 units each way at 1.0.0), whole in the 630 by
		// 604 pixels above the bar, which leave it less height than width.
		await expect.poll(() => fittedBy(canvas)).toBe('its height');
	});

	it('fits the whole tree by its width in a room higher than the shape of the tree', async () => {
		const panel = await panelOf();
		panel.style.setProperty('--build-tab-height', '760px');
		flushSync();

		const canvas = canvasIn(panel);
		await expect.poll(() => [canvas.clientWidth, canvas.clientHeight]).toEqual([630, 760]);
		await expect.poll(() => fittedBy(canvas)).toBe('its width');
	});

	it('fits the whole tree alone on the Tree tab, in the whole window', async () => {
		const panel = await panelOf();

		shownTab.show('tree');
		flushSync();

		const canvas = canvasIn(panel);
		await expect.poll(() => [canvas.clientWidth, canvas.clientHeight]).toEqual([960, 640]);
		await expect.poll(() => fittedBy(canvas)).toBe('its height');
	});

	it('zooms the tree by − and + and fits it whole again, by buttons a screen reader names', async () => {
		await commands.setMotion('reduce');
		const panel = await panelOf();
		const canvas = canvasIn(panel);
		await expect.poll(() => fittedBy(canvas)).toBe('its height');

		await page.getByRole('button', { name: 'Zoom out' }).click();
		// Farther by 1.4: the tree narrower than its room.
		await expect.poll(() => fittedBy(canvas)).toBe(undefined);
		await page.getByRole('button', { name: 'Zoom in' }).click();
		await expect.poll(() => fittedBy(canvas)).toBe('its height');
		await page.getByRole('button', { name: 'Zoom in' }).click();
		await expect.poll(() => fittedBy(canvas)).toBe(undefined);
		await page.getByRole('button', { name: 'Fit the build' }).click();

		await expect.poll(() => fittedBy(canvas)).toBe('its height');
	});

	it('draws the tree of the build shown, read once, at the level shown', async () => {
		const drawnFor: KeptTree[] = [];
		const levels: number[] = [];
		const build = {
			...openedBuild('a build'),
			kept: keptInTests({
				drawnTree: (tree) => {
					drawnFor.push(tree);
					return tree.drawnWithoutABuild();
				},
				treeAt: (_tree, level) => {
					levels.push(level);
					return noPassiveAt();
				}
			})
		};
		await panelOf(build);

		openBuilds.showLevel(40);
		flushSync();

		const { passiveTree } = await pageGameData.load();
		expect(drawnFor).toEqual([passiveTree.kept]);
		expect(levels).toEqual([100, 40]);
	});

	it('draws the portrait of the ascendancy of the build at the centre of its tree, at 40 %', async () => {
		const panel = await panelOf({ ...openedBuild('a build'), ascendancy: 'Ranger1' });
		const { passiveTree } = await pageGameData.load();
		const canvas = canvasIn(panel);

		const size = { widthPixels: 630, heightPixels: 640 };
		const centre = placeOnCanvas(
			viewFitting(passiveTree.drawn.passives, size, BOTTOM_BAR_PIXELS),
			size,
			{
				x: 0,
				y: 0
			}
		);
		await expect
			.poll(() => pixelAt(canvas, Math.round(centre.xPixels), Math.round(centre.yPixels))[3])
			.toBe(102);
	});

	it('fits another build shown on the Tree tab whole again, as it fits the first', async () => {
		await commands.setMotion('reduce');
		const panel = await panelOf();
		shownTab.show('tree');
		flushSync();
		await expect.poll(() => fittedBy(canvasIn(panel))).toBe('its height');
		await page.getByRole('button', { name: 'Zoom in' }).click();
		await expect.poll(() => fittedBy(canvasIn(panel))).toBe(undefined);

		openBuilds.open(openedBuild('another build'));
		flushSync();

		await expect.poll(() => fittedBy(canvasIn(panel))).toBe('its height');
	});

	it('reads the tree of the build shown again only for another build, not when another closes', async () => {
		const drawnFor: KeptTree[] = [];
		const shown = {
			...openedBuild('the build shown'),
			kept: keptInTests({
				drawnTree: (tree) => {
					drawnFor.push(tree);
					return tree.drawnWithoutABuild();
				}
			})
		};
		await panelOf(shown);
		openBuilds.open(openedBuild('another build'));
		openBuilds.show(shown.contentKey);
		flushSync();
		drawnFor.length = 0;

		openBuilds.close('another build');
		flushSync();

		expect(drawnFor).toEqual([]);
	});

	it('shows the card of a passive on hover beside it, asking the core once a passive', async () => {
		const { asked, placeOf, hoverAt, size, box } = await treeWithPassiveCards();
		const honedInstincts = placeOf('ranger_huntress_notable2');

		hoverAt(honedInstincts);
		hoverAt({ ...honedInstincts, xPixels: honedInstincts.xPixels + 0.5 });

		expect(asked).toEqual([[honedInstincts.drawnPlace, 100]]);
		expect(pinnedCard()?.classList).toContain('is-open');
		expect(pinnedCard()?.querySelector('.title-words')?.textContent.trim()).toBe('Honed Instincts');
		expect(pinnedCard()?.querySelector('.state')?.textContent.trim()).toBe('Taken at level 16');
		// In the right half of the tree, the card lies left of the passive.
		expect(honedInstincts.xPixels).toBeGreaterThan(size.widthPixels / 2);
		expect(pinnedCard()?.getBoundingClientRect().right).toBeLessThan(
			box.left + honedInstincts.xPixels
		);

		// Straight to another passive: the card stays open, on it.
		const coldPenetration = placeOf('cold_penetration8');
		hoverAt(coldPenetration);
		expect(pinnedCard()?.classList).toContain('is-open');
		expect(pinnedCard()?.querySelector('.title-words')?.textContent.trim()).toBe(
			'Cold Penetration'
		);
		expect(asked).toEqual([
			[honedInstincts.drawnPlace, 100],
			[coldPenetration.drawnPlace, 100]
		]);
	});

	it('closes the card of a passive when the tree moves under the pointer or the level changes', async () => {
		const { canvas, asked, placeOf, hoverAt, box } = await treeWithPassiveCards();
		const honedInstincts = placeOf('ranger_huntress_notable2');
		hoverAt(honedInstincts);

		canvas.dispatchEvent(
			new WheelEvent('wheel', {
				bubbles: true,
				cancelable: true,
				clientX: box.left + honedInstincts.xPixels,
				deltaY: 0
			})
		);
		flushSync();
		expect(pinnedCard()?.classList).not.toContain('is-open');

		hoverAt(honedInstincts);
		expect(pinnedCard()?.classList).toContain('is-open');
		openBuilds.showLevel(40);
		flushSync();
		expect(pinnedCard()?.classList).not.toContain('is-open');
		hoverAt(honedInstincts);
		expect(asked).toEqual([
			[honedInstincts.drawnPlace, 100],
			[honedInstincts.drawnPlace, 100],
			[honedInstincts.drawnPlace, 40]
		]);
	});

	it('lets the pointer through the card of a passive to the tree, the card closed at once off the passive', async () => {
		const { canvas, placeOf, hoverAt } = await treeWithPassiveCards();
		hoverAt(placeOf('ranger_huntress_notable2'));
		expect(pinnedCard()?.classList).toContain('is-open');

		// Off the passive, the card closes without waiting for the pointer to reach it (specs.md,
		// Passive tree).
		const card = pinnedCard()?.getBoundingClientRect() ?? new DOMRect();
		const underTheCard = document.elementFromPoint(
			card.left + card.width / 2,
			card.top + card.height / 2
		);
		expect(underTheCard).toBe(canvas);
		hoverAt({ xPixels: 1, yPixels: 1 });
		expect(pinnedCard()?.classList).not.toContain('is-open');
	});

	it('lays the bar under the tree on a band of 36 pixels, the tree fitted above it', async () => {
		const panel = await panelOf();
		const canvas = canvasIn(panel);
		const bar = panel.querySelector<HTMLElement>('.bottom-bar');
		await expect.poll(() => fittedBy(canvas)).toBe('its height');

		const { left, right, bottom } = canvas.getBoundingClientRect();
		const band = bar?.getBoundingClientRect();
		expect([band?.left, band?.right, band?.bottom, band?.height]).toEqual([
			left,
			right,
			bottom,
			36
		]);
		const sideColumn = getComputedStyle(document.documentElement).getPropertyValue('--side-column');
		expect(bar === null ? undefined : channelsOf(getComputedStyle(bar).backgroundColor)).toEqual([
			...channelsOfHex(sideColumn),
			0.9
		]);
		expect(bar?.classList).toContain('graph-paper');
	});

	it('leaves the pointer to the tree under its bar, but for its buttons', async () => {
		const panel = await panelOf();
		const canvas = canvasIn(panel);
		const { left, right, bottom } = canvas.getBoundingClientRect();
		const secondSetButton = page.getByRole('button', { name: 'Set II' }).element();
		const secondSet = secondSetButton.getBoundingClientRect();
		const counts = page
			.getByText(/· Ascendancy/)
			.element()
			.getBoundingClientRect();
		const inTheBand = bottom - 18;

		// On the counts in the middle of the band, and on the band between Set II and the counts.
		expect(document.elementFromPoint((left + right) / 2, inTheBand)).toBe(canvas);
		expect(document.elementFromPoint((secondSet.right + counts.left) / 2, inTheBand)).toBe(canvas);
		expect(document.elementFromPoint(secondSet.left + 4, inTheBand)?.closest('button')).toBe(
			secondSetButton
		);
	});

	it('writes the points the build has spent at the level in the middle of the bar under the tree', async () => {
		const pointsAt = (level: number): TreeAtLevel => ({
			...noPassiveAt(),
			pointsSpent:
				level === 1
					? { shared: 1, firstSet: 0, secondSet: 0, ascendancy: 0, ascendancyPoints: 8 }
					: { shared: 79, firstSet: 29, secondSet: 23, ascendancy: 9, ascendancyPoints: 8 }
		});
		const panel = await panelOf({
			...openedBuild('a build'),
			kept: keptInTests({ treeAt: (_tree, level) => pointsAt(level) })
		});

		const counts = page.getByText(/· Ascendancy/);
		// More points of the ascendancy than a character can spend, said as they are.
		await expect.element(counts).toHaveTextContent('79 points · I 29 · II 23 · Ascendancy 9/8');
		openBuilds.showLevel(1);
		flushSync();
		await expect.element(counts).toHaveTextContent('1 point · I 0 · II 0 · Ascendancy 0/8');
		const { left, right } = canvasIn(panel).getBoundingClientRect();
		const box = counts.element().getBoundingClientRect();
		expect((box.left + box.right) / 2).toBeCloseTo((left + right) / 2, 0);
	});

	it('shows the weapon set chosen under the tree on the whole page, as the inventory chooses it', async () => {
		await panelOf();
		const setButtons = page.getByRole('group', { name: 'Weapon set' }).getByRole('button');
		const pressed = (): (string | null)[] =>
			setButtons.elements().map((button) => button.getAttribute('aria-pressed'));
		expect(setButtons.elements().map((button) => button.textContent.trim())).toEqual([
			'Set I',
			'Set II'
		]);
		expect(pressed()).toEqual(['true', 'false']);

		await page.getByRole('button', { name: 'Set II' }).click();

		expect(shownWeaponSet.current).toBe(2);
		expect(pressed()).toEqual(['false', 'true']);
		shownWeaponSet.show(1);
		flushSync();
		expect(pressed()).toEqual(['true', 'false']);
	});
});
