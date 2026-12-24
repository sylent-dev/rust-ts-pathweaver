// The panel of the stats of the passives on the page of a build, in a real browser: Stats in the
// bar of the tree that opens it, its head, its lines added up at the level and in the weapon set
// shown, those changed since the level before first, its texts without a line, and what closes
// it.

import { flushSync } from 'svelte';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { tabPanelOf } from '#lib/build/build-tab-panel.test-helper.ts';
import type { PassiveKind, TreeAtLevel } from '#lib/core.ts';
import type { GameData } from '#lib/game-data/game-data.ts';
import { gameWords } from '#lib/game-data/game-words.ts';
import { unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { shownTab } from '#lib/page/build-tab.svelte.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { openBuilds } from '#lib/page/open-builds.svelte.ts';
import {
	keptInTests,
	noPassiveAt,
	openedBuild,
	passiveTaken
} from '#lib/page/opened-build.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import { statsPanel } from '#lib/page/stats-panel.svelte.ts';
import { shownWeaponSet } from '#lib/page/weapon-set.svelte.ts';
import { tokenColour } from '#lib/style/token-colour.test-helper.ts';
import '#lib/style/tokens.css';
import '#lib/style/base.css';

let gameData: GameData;
beforeAll(async () => {
	gameData = await pageGameData.load();
});

afterEach(async () => {
	unmountEveryComponent();
	await resetPageState();
	document.body.replaceChildren();
});

/** The places, among the passives drawn without a build, of the first ones of a kind. */
function placesOf(kind: PassiveKind, count: number): number[] {
	const places = [...gameData.passiveTree.drawn.passives.entries()]
		.filter(([, passive]) => passive.kind === kind)
		.map(([place]) => place)
		.slice(0, count);
	if (places.length < count) {
		throw new Error(`fewer than ${String(count)} passives of the kind ${kind}`);
	}
	return places;
}

/** The place, among the passives drawn without a build, of the first one of a name. */
function placeOf(name: string): number {
	const place = gameData.passiveTree.drawn.passives.findIndex(
		({ textsId }) => gameData.passiveText(textsId)?.name === name
	);
	if (place === -1) {
		throw new Error(`no passive named ${name}`);
	}
	return place;
}

/** The stats of a passive drawn without a build, as the game data write them. */
function statsOf(place: number): readonly string[] {
	const textsId = gameData.passiveTree.drawn.passives[place]?.textsId;
	return (textsId === undefined ? undefined : gameData.passiveText(textsId)?.stats) ?? [];
}

/**
 * A build that takes an attribute passive from level 1, a second from level 10, and a notable in
 * set II alone from level 1; the first attribute passive and the notable, their places.
 */
function buildOfTwoAttributesAndANotable() {
	const [firstAttribute = 0, secondAttribute = 0] = placesOf('attribute', 2);
	const [notable = 0] = placesOf('notable', 1);
	const treeAt = (_tree: unknown, level: number): TreeAtLevel => ({
		...noPassiveAt(),
		// Against the order of the tree, which the core gives: the panel orders them itself.
		passives: [
			passiveTaken({ drawnPlace: firstAttribute, heldSince: 1 }),
			...(level >= 10 ? [passiveTaken({ drawnPlace: secondAttribute, heldSince: 10 })] : []),
			passiveTaken({ drawnPlace: notable, heldSince: 1, weaponSets: 'secondSetAlone' })
		].toSorted((one, other) => other.drawnPlace - one.drawnPlace)
	});
	return {
		build: { ...openedBuild('a build'), kept: keptInTests({ treeAt }) },
		firstAttribute,
		notable
	};
}

/** A build that takes these passives at every level, since level 1. */
function buildTaking(places: readonly number[]) {
	const treeAt = (): TreeAtLevel => ({
		...noPassiveAt(),
		passives: places.map((place) => passiveTaken({ drawnPlace: place, heldSince: 1 }))
	});
	return { ...openedBuild('a build'), kept: keptInTests({ treeAt }) };
}

/** The panel of the tabs of the build shown, in a page of 1,200 pixels, this build open. */
function panelOf(build: ReturnType<typeof openedBuild>): Promise<HTMLElement> {
	return tabPanelOf(build, 1200);
}

/** Stats in the bar of the tree. */
function statsButtonIn(panel: HTMLElement): HTMLButtonElement {
	const button = [...panel.querySelectorAll('button')].find(
		(candidate) => candidate.textContent.trim() === 'Stats'
	);
	if (button === undefined) {
		throw new Error('no Stats in the bar of the tree');
	}
	return button;
}

/** The panel of the stats, none while it is closed. */
function statsIn(panel: HTMLElement): HTMLElement | null {
	return panel.querySelector('section[aria-label="Passive stats"]');
}

/** The lines of the panel of the stats, each its text and whether it is marked as changed. */
function linesIn(panel: HTMLElement): [string, boolean][] {
	return [...(statsIn(panel)?.querySelectorAll('li') ?? [])].map((line) => [
		line.textContent.trim(),
		line.classList.contains('is-changed')
	]);
}

/** What the panel of the stats says under its title, or in place of its lines. */
function textIn(panel: HTMLElement, selector: string): string | undefined {
	return statsIn(panel)?.querySelector(selector)?.textContent.trim();
}

describe('the panel of the stats of the passives', () => {
	it('is opened by Stats, over the right of the tree, Stats then pressed', async () => {
		const { build } = buildOfTwoAttributesAndANotable();
		const panel = await panelOf(build);
		expect(statsIn(panel)).toBeNull();
		await expect
			.element(page.elementLocator(statsButtonIn(panel)))
			.toHaveAttribute('aria-pressed', 'false');

		await userEvent.click(statsButtonIn(panel));
		flushSync();

		const stats = statsIn(panel)?.getBoundingClientRect();
		const canvas = panel.querySelector('canvas')?.getBoundingClientRect();
		expect([stats?.width, stats?.right, stats?.top]).toEqual([300, canvas?.right, canvas?.top]);
		expect(stats?.bottom).toBe((canvas?.bottom ?? 0) - 36);
		expect(statsButtonIn(panel).getAttribute('aria-pressed')).toBe('true');
		expect(textIn(panel, 'h2')).toBe('Passive stats');
		expect(textIn(panel, 'p')).toBe('At 100 · Set I · passives only, no jewels nor gear');
	});

	it('adds up the passives at the level, the lines changed since the level before first', async () => {
		const { build } = buildOfTwoAttributesAndANotable();
		const panel = await panelOf(build);
		openBuilds.showLevel(10);
		await userEvent.click(statsButtonIn(panel));
		flushSync();

		expect(linesIn(panel)).toEqual([['+10 to any Attribute', true]]);
		const number = statsIn(panel)?.querySelector('li .number');
		expect(number?.textContent).toBe('10');
		expect(getComputedStyle(number ?? document.body).color).toBe(tokenColour('--accent'));

		openBuilds.showLevel(11);
		flushSync();
		expect(linesIn(panel)).toEqual([['+10 to any Attribute', false]]);
	});

	it('shows the numbers of a line bad for the player in red, changed at the level or not', async () => {
		// « 40% increased maximum Energy Shield », « 5% of Damage taken bypasses Energy Shield ».
		const heavyBuffer = placeOf('Heavy Buffer');
		const treeAt = (_tree: unknown, level: number): TreeAtLevel => ({
			...noPassiveAt(),
			passives: level >= 10 ? [passiveTaken({ drawnPlace: heavyBuffer, heldSince: 10 })] : []
		});
		const panel = await panelOf({ ...openedBuild('a build'), kept: keptInTests({ treeAt }) });
		await userEvent.click(statsButtonIn(panel));
		const coloursAt = (level: number) => {
			openBuilds.showLevel(level);
			flushSync();
			return [...(statsIn(panel)?.querySelectorAll('li .number') ?? [])].map((number) => [
				number.textContent,
				getComputedStyle(number).color
			]);
		};

		const bad = ['5', tokenColour('--stat-bad')];
		expect(coloursAt(10)).toEqual([['40', tokenColour('--accent')], bad]);
		expect(coloursAt(11)).toEqual([['40', tokenColour('--text')], bad]);
	});

	it('marks no line at the lowest level, which nothing comes before', async () => {
		const { build } = buildOfTwoAttributesAndANotable();
		const panel = await panelOf(build);
		openBuilds.showLevel(1);
		await userEvent.click(statsButtonIn(panel));
		flushSync();

		expect(linesIn(panel)).toEqual([['+5 to any Attribute', false]]);
		expect(textIn(panel, 'p')).toBe('At 1 · Set I · passives only, no jewels nor gear');
	});

	it('follows the weapon set shown, the passives of set II added in set II', async () => {
		const { build, firstAttribute, notable } = buildOfTwoAttributesAndANotable();
		const panel = await panelOf(build);
		await userEvent.click(statsButtonIn(panel));
		shownWeaponSet.show(2);
		flushSync();

		expect(textIn(panel, 'p')).toBe('At 100 · Set II · passives only, no jewels nor gear');
		// Both taken since level 1, given against the order of the tree: in its order.
		const attributeLines = ['+10 to any Attribute'];
		const notableLines = statsOf(notable).map(gameWords);
		expect(linesIn(panel).map(([text]) => text)).toEqual(
			firstAttribute < notable
				? [...attributeLines, ...notableLines]
				: [...notableLines, ...attributeLines]
		);
	});

	it('says when the build has taken no passive, or none with a stat', async () => {
		const [classStart = 0] = placesOf('classStart', 1);
		expect(statsOf(classStart)).toEqual([]);
		const noPassive = await panelOf(buildTaking([]));
		await userEvent.click(statsButtonIn(noPassive));
		flushSync();
		expect(textIn(noPassive, '.empty')).toBe('No passive taken at 100');

		unmountEveryComponent();
		await resetPageState();
		const noStat = await panelOf(buildTaking([classStart]));
		await userEvent.click(statsButtonIn(noStat));
		flushSync();
		expect(textIn(noStat, '.empty')).toBe('No stats on the passives taken at 100');
	});

	it('is closed by its cross and by Stats again, and kept from the Overview to the Tree tab', async () => {
		const { build } = buildOfTwoAttributesAndANotable();
		const panel = await panelOf(build);
		await userEvent.click(statsButtonIn(panel));
		shownTab.show('tree');
		flushSync();
		const onTheTreeTab = statsIn(panel) !== null;

		const cross = statsIn(panel)?.querySelector('button');
		await userEvent.click(cross ?? document.body);
		flushSync();
		const afterTheCross = statsIn(panel);
		await userEvent.click(statsButtonIn(panel));
		await userEvent.click(statsButtonIn(panel));
		flushSync();

		expect([onTheTreeTab, afterTheCross, statsIn(panel), statsPanel.isOpen]).toEqual([
			true,
			null,
			null,
			false
		]);
	});
});
