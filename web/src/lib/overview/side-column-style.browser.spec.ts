// The looks of the right column that the global style sheet gives (base.css), in a real browser:
// its titles in the font of the titles, its links « and N more … » alike. Apart from the tests of
// the column, whose measures were taken without that sheet.

import { flushSync } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import type { LevelChange } from '#lib/core.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { keptInTests, openedBuild } from '#lib/page/opened-build.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { shownSkill } from '#lib/skills/shown-skills.test-helper.ts';
import '#lib/style/tokens.css';
import '#lib/style/base.css';
import SideColumn from './SideColumn.svelte';

const BONESHATTER_ID = 'Metadata/Items/Gems/SkillGemBoneshatter';

/** The elements a test adds to the page, removed after it. */
let elementsAddedToThePage: HTMLElement[] = [];

afterEach(async () => {
	unmountEveryComponent();
	for (const element of elementsAddedToThePage) {
		element.remove();
	}
	elementsAddedToThePage = [];
	await resetPageState();
});

/** These properties of the computed style of an element. */
function styleOf(element: Element, properties: readonly string[]): Record<string, string> {
	const style = getComputedStyle(element);
	return Object.fromEntries(properties.map((name) => [name, style.getPropertyValue(name)]));
}

/**
 * A column of 300 pixels at a level of eight changes, six drawn, and eleven skills, the last
 * folded: it draws « and 2 more changes » and « and N more skills ».
 */
async function crowdedColumn(): Promise<HTMLElement> {
	await pageGameData.load();
	const passives = (count: number): LevelChange => ({
		kind: 'passivesTaken',
		weaponSet: 'shared',
		passiveCount: count
	});
	const kept = keptInTests(
		() => ({ changes: [1, 2, 3, 4, 5, 6, 7, 8].map(passives), more: 0 }),
		() => ({ skills: Array.from({ length: 11 }, () => shownSkill(BONESHATTER_ID)) })
	);
	const target = document.createElement('div');
	target.style.cssText = 'display: flex; height: 300px';
	document.body.append(target);
	elementsAddedToThePage.push(target);
	mountForTest(SideColumn, { target, props: { build: { ...openedBuild('key'), kept }, level: 1 } });
	flushSync();
	return target;
}

const TITLE_FONT = ['font-family', 'font-weight', 'letter-spacing', 'text-transform'];
const MORE_LINK = [
	'color',
	'font-size',
	'font-weight',
	'background-color',
	'border-top-width',
	'padding-left',
	'cursor'
];

describe('the right column of the Overview', () => {
	it('draws its two titles in the font of the titles', async () => {
		const column = await crowdedColumn();
		const titles = [...column.querySelectorAll('h2')].map((title) => [
			title.textContent.trim(),
			styleOf(title, TITLE_FONT)
		]);

		const titleFont = {
			'font-family': 'Manrope, sans-serif',
			'font-weight': '600',
			'letter-spacing': '-0.3px',
			'text-transform': 'none'
		};
		expect(titles).toEqual([
			['New at 1', titleFont],
			['Skills', titleFont]
		]);
	});

	it('draws « and N more changes » and « and N more skills » alike, in the colour of the text on hover', async () => {
		const column = await crowdedColumn();
		const [changesLink, skillsLink] = column.querySelectorAll('button.more');
		if (changesLink === undefined || skillsLink === undefined) {
			throw new Error('a link « and N more » is missing');
		}
		const looks = [styleOf(changesLink, MORE_LINK), styleOf(skillsLink, MORE_LINK)];
		await userEvent.hover(page.elementLocator(skillsLink));
		const hovered = styleOf(skillsLink, ['color']);

		const link = {
			color: 'rgb(96, 165, 250)',
			'font-size': '12px',
			'font-weight': '600',
			'background-color': 'rgba(0, 0, 0, 0)',
			'border-top-width': '0px',
			'padding-left': '0px',
			cursor: 'pointer'
		};
		expect([
			changesLink.textContent.trim(),
			skillsLink.textContent.trim().replace(/\d+/, 'N'),
			looks,
			hovered
		]).toEqual([
			'and 2 more changes',
			'and N more skills',
			[link, link],
			{ color: 'rgb(227, 234, 245)' }
		]);
	});
});
