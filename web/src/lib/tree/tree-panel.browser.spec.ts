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
import { placeOnCanvas, viewFitting } from './tree-view.ts';
import '#lib/style/tokens.css';
import '#lib/style/base.css';

afterEach(async () => {
	unmountEveryComponent();
	await resetPageState();
	document.body.replaceChildren();
});

/** The panel of the tabs of a build shown in a page of 960 pixels, the game data loaded. */
async function panelOfABuild(): Promise<HTMLElement> {
	await page.viewport(960, 800);
	await pageGameData.load();
	const build = openedBuild('a build');
	openBuilds.open(build);
	const target = document.createElement('div');
	target.style.cssText = 'position: absolute; left: 0; top: 0; width: 960px;';
	document.body.append(target);
	mountForTest(BuildTabPanel, { target, props: { id: 'panel', build } });
	flushSync();
	return target;
}

/**
 * The panel of the tabs of the build shown, which follows the build shown as the page gives it,
 * in a page of 960 pixels, this build open and the game data loaded.
 */
async function panelOfTheBuildShown(build = openedBuild('a build')): Promise<HTMLElement> {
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
 * Which side of its canvas the tree drawn is fitted by: its passives 40 pixels from two opposite
 * edges, give or take their radius, and farther from the two others; none when it is cut, off
 * its middle, or not drawn.
 */
function fittedBy(canvas: HTMLCanvasElement): 'its width' | 'its height' | undefined {
	const [left = 0, top = 0, right = 0, bottom = 0] = marginsOf(canvas) ?? [];
	const isFitted = (margin: number): boolean => margin >= 20 && margin <= 45;
	if (isFitted(left) && isFitted(right) && top > 45 && bottom > 45) {
		return 'its width';
	}
	if (isFitted(top) && isFitted(bottom) && left > 45 && right > 45) {
		return 'its height';
	}
	return undefined;
}

/** The words of the legend over the tree, each beside its mark. */
function wordsOfTheLegend(): string[] {
	const legend = page.getByText('shared').element().parentElement;
	return [...(legend?.children ?? [])].map((words) => words.textContent.trim());
}

describe('the panel of the passive tree', () => {
	it('frames the whole tree of the game in the Overview, in the room the right column leaves', async () => {
		const panel = await panelOfABuild();

		const canvas = canvasIn(panel);

		// 960 pixels less the 330 of the column: the line between the two has no width in the style.
		await expect.poll(() => [canvas.clientWidth, canvas.clientHeight]).toEqual([630, 668]);
		// The tree of 0.5.5, 24,535 units wide and 25,003 high, whole in a room higher than wide.
		await expect.poll(() => fittedBy(canvas)).toBe('its width');
	});

	it('frames the whole tree alone on the Tree tab, in the whole window', async () => {
		const panel = await panelOfABuild();

		shownTab.show('tree');
		flushSync();

		const canvas = canvasIn(panel);
		await expect.poll(() => [canvas.clientWidth, canvas.clientHeight]).toEqual([960, 668]);
		await expect.poll(() => fittedBy(canvas)).toBe('its height');
	});

	it('zooms the tree by − and + and frames it whole again, by buttons a screen reader names', async () => {
		await commands.setMotion('reduce');
		const panel = await panelOfABuild();
		const canvas = canvasIn(panel);
		await expect.poll(() => fittedBy(canvas)).toBe('its width');

		await page.getByRole('button', { name: 'Zoom out' }).click();
		// Farther by 1.4: the tree narrower than its room.
		await expect.poll(() => fittedBy(canvas)).toBe(undefined);
		await page.getByRole('button', { name: 'Zoom in' }).click();
		await expect.poll(() => fittedBy(canvas)).toBe('its width');
		await page.getByRole('button', { name: 'Zoom in' }).click();
		await expect.poll(() => fittedBy(canvas)).toBe(undefined);
		await page.getByRole('button', { name: 'Fit the build' }).click();

		await expect.poll(() => fittedBy(canvas)).toBe('its width');
	});

	it('draws the tree of the build shown, read once, at the level shown', async () => {
		await page.viewport(960, 800);
		await pageGameData.load();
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
		openBuilds.open(build);
		mountForTest(BuildTabPanel, { target: document.body, props: { id: 'panel', build } });
		flushSync();

		openBuilds.showLevel(40);
		flushSync();

		const { passiveTree } = await pageGameData.load();
		expect(drawnFor).toEqual([passiveTree.kept]);
		expect(levels).toEqual([100, 40]);
	});

	it('draws the portrait of the ascendancy of the build at the centre of its tree, at 40 %', async () => {
		await page.viewport(960, 800);
		const { passiveTree } = await pageGameData.load();
		const build = { ...openedBuild('a build'), ascendancy: 'Ranger1' };
		openBuilds.open(build);
		mountForTest(BuildTabPanel, { target: document.body, props: { id: 'panel', build } });
		flushSync();
		const canvas = canvasIn(document.body);

		const size = { widthPixels: 630, heightPixels: 668 };
		const centre = placeOnCanvas(viewFitting(passiveTree.drawn.passives, size), size, {
			x: 0,
			y: 0
		});
		await expect
			.poll(() => pixelAt(canvas, Math.round(centre.xPixels), Math.round(centre.yPixels))[3])
			.toBe(102);
	});

	it('frames another build shown on the Tree tab whole again, as it frames the first', async () => {
		await commands.setMotion('reduce');
		const panel = await panelOfTheBuildShown();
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
		await panelOfTheBuildShown(shown);
		openBuilds.open(openedBuild('another build'));
		openBuilds.show(shown.contentKey);
		flushSync();
		drawnFor.length = 0;

		openBuilds.close('another build');
		flushSync();

		expect(drawnFor).toEqual([]);
	});

	it('shows the card of a passive on hover beside it, asking the core once a passive, closed off it, by the wheel or another level', async () => {
		await page.viewport(960, 800);
		const gameData = await pageGameData.load();
		const asked: [drawnPlace: number, level: number][] = [];
		const build = {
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
		};
		openBuilds.open(build);
		mountForTest(BuildTabPanel, { target: document.body, props: { id: 'panel', build } });
		flushSync();
		const canvas = canvasIn(document.body);
		// Sized to its box, once it has drawn the tree.
		await expect.poll(() => canvas.width).toBeGreaterThan(300);
		const { passives } = gameData.passiveTree.drawn;
		const honedInstincts = passives.findIndex(
			(passive) => passive.textsId === 'ranger_huntress_notable2'
		);
		const size = { widthPixels: canvas.clientWidth, heightPixels: canvas.clientHeight };
		const view = viewFitting(passives, size);
		const passive = passives[honedInstincts] ?? { x: 0, y: 0 };
		const { xPixels, yPixels } = placeOnCanvas(view, size, passive);
		const box = canvas.getBoundingClientRect();
		const hoverAt = (x: number, y = yPixels) =>
			canvas.dispatchEvent(
				new PointerEvent('pointermove', {
					bubbles: true,
					pointerType: 'mouse',
					clientX: box.left + x,
					clientY: box.top + y
				})
			);
		const pinnedCard = () => document.querySelector<HTMLElement>('.pinned-card');

		hoverAt(xPixels);
		hoverAt(xPixels + 0.5);
		flushSync();

		expect(asked).toEqual([[honedInstincts, 100]]);
		expect(pinnedCard()?.classList).toContain('is-open');
		expect(pinnedCard()?.querySelector('.title-words')?.textContent.trim()).toBe('Honed Instincts');
		expect(pinnedCard()?.querySelector('.state')?.textContent.trim()).toBe('Taken at level 16');
		// In the right half of the tree, the card lies left of the passive.
		expect(xPixels).toBeGreaterThan(size.widthPixels / 2);
		expect(pinnedCard()?.getBoundingClientRect().right).toBeLessThan(box.left + xPixels);

		// Straight to another passive: the card stays open, on it.
		const coldPenetration = passives.findIndex((drawn) => drawn.textsId === 'cold_penetration8');
		const other = placeOnCanvas(view, size, passives[coldPenetration] ?? { x: 0, y: 0 });
		hoverAt(other.xPixels, other.yPixels);
		flushSync();
		expect(pinnedCard()?.classList).toContain('is-open');
		expect(pinnedCard()?.querySelector('.title-words')?.textContent.trim()).toBe(
			'Cold Penetration'
		);
		hoverAt(xPixels);
		flushSync();

		canvas.dispatchEvent(
			new WheelEvent('wheel', {
				bubbles: true,
				cancelable: true,
				clientX: box.left + xPixels,
				deltaY: 0
			})
		);
		flushSync();
		expect(pinnedCard()?.classList).not.toContain('is-open');

		hoverAt(xPixels);
		flushSync();
		expect(pinnedCard()?.classList).toContain('is-open');
		openBuilds.showLevel(40);
		flushSync();
		expect(pinnedCard()?.classList).not.toContain('is-open');
		hoverAt(xPixels);
		flushSync();
		expect(asked).toEqual([
			[honedInstincts, 100],
			[coldPenetration, 100],
			[honedInstincts, 100],
			[honedInstincts, 100],
			[honedInstincts, 40]
		]);

		// The pointer goes through the card to the tree under it, and off the passive the card
		// closes at once, without waiting for the pointer to reach it (specs.md, Passive tree).
		expect(pinnedCard()?.classList).toContain('is-open');
		const card = pinnedCard()?.getBoundingClientRect() ?? new DOMRect();
		const underTheCard = document.elementFromPoint(
			card.left + card.width / 2,
			card.top + card.height / 2
		);
		expect(underTheCard).toBe(canvas);
		hoverAt(1, 1);
		flushSync();
		expect(pinnedCard()?.classList).not.toContain('is-open');
	});

	it('leaves the pointer to the tree under the gradients of its legend and of its bar', async () => {
		const panel = await panelOfABuild();
		const canvas = canvasIn(panel);
		const { left, right, top, bottom } = canvas.getBoundingClientRect();
		const middle = (left + right) / 2;

		// On the words of the legend, and on the counts in the middle of the bar.
		expect(document.elementFromPoint(middle, top + 14)).toBe(canvas);
		expect(document.elementFromPoint(middle, bottom - 21)).toBe(canvas);
		// On the gradient of the bar, above its buttons.
		expect(document.elementFromPoint(left + 20, bottom - 50)).toBe(canvas);
	});

	it('writes the points the build has spent at the level in the middle of the bar under the tree', async () => {
		await page.viewport(960, 800);
		await pageGameData.load();
		const pointsAt = (level: number): TreeAtLevel => ({
			...noPassiveAt(),
			pointsSpent:
				level === 1
					? { shared: 1, firstSet: 0, secondSet: 0, ascendancy: 0, ascendancyPoints: 8 }
					: { shared: 79, firstSet: 29, secondSet: 23, ascendancy: 9, ascendancyPoints: 8 }
		});
		const build = {
			...openedBuild('a build'),
			kept: keptInTests({ treeAt: (_tree, level) => pointsAt(level) })
		};
		openBuilds.open(build);
		mountForTest(BuildTabPanel, { target: document.body, props: { id: 'panel', build } });
		flushSync();

		const counts = page.getByText(/· Ascendancy/);
		// More points of the ascendancy than a character can spend, said as they are.
		await expect.element(counts).toHaveTextContent('79 points · I 29 · II 23 · Ascendancy 9/8');
		openBuilds.showLevel(1);
		flushSync();
		await expect.element(counts).toHaveTextContent('1 point · I 0 · II 0 · Ascendancy 0/8');
		const { left, right } = canvasIn(document.body).getBoundingClientRect();
		const box = counts.element().getBoundingClientRect();
		expect((box.left + box.right) / 2).toBeCloseTo((left + right) / 2, 0);
	});

	it('shows the weapon set chosen under the tree on the whole page, as the inventory chooses it', async () => {
		await panelOfABuild();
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

	it('names the colours of the links and the ring of what is new at the level in the legend', async () => {
		await panelOfABuild();

		expect(wordsOfTheLegend()).toEqual(['shared', 'set I', 'set II', 'new at 100']);
		openBuilds.showLevel(40);
		flushSync();
		expect(wordsOfTheLegend()).toEqual(['shared', 'set I', 'set II', 'new at 40']);
	});

	it('leaves the ring of what is new out of the legend of a snapshot, new at no level', async () => {
		await page.viewport(960, 800);
		await pageGameData.load();
		const build = openedBuild('a snapshot');
		const snapshot = { ...build, levels: { ...build.levels, isSnapshot: true } };
		openBuilds.open(snapshot);
		mountForTest(BuildTabPanel, { target: document.body, props: { id: 'panel', build: snapshot } });
		flushSync();

		expect(wordsOfTheLegend()).toEqual(['shared', 'set I', 'set II']);
	});
});
