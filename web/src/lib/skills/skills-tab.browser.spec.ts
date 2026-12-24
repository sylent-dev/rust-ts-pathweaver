// The Skills tab in a real browser: a card per skill at the level, named from the game data, its
// icon as its badge, its supports written out, the skill a spirit gem triggers after « ↳ », what is
// new at the level, and its columns.

import { flushSync } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { commands } from 'vitest/browser';
import type { ShownSkills } from '#lib/core.ts';
import { GAME_VERSION, gemIconFolder } from '#lib/game-data/format.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { keptInTests } from '#lib/page/opened-build.test-helper.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import '#lib/style/base.css';
import '#lib/style/tokens.css';
import { backgroundOf, tokenColour } from '#lib/style/token-colour.test-helper.ts';
import { gemMarkIn } from './gem-mark.test-helper.ts';
import { shownSkill, shownSupport } from './shown-skills.test-helper.ts';
import SkillsTab from './SkillsTab.svelte';
import { heightsInRooms, tabRoom } from '#lib/build/tab-room.test-helper.ts';

const BONESHATTER_ID = 'Metadata/Items/Gems/SkillGemBoneshatter';
const BRUTALITY_ID = 'Metadata/Items/Gems/SupportGemBrutality';
const CAST_ON_CRITICAL_ID = 'Metadata/Items/Gems/SkillGemCastOnCritical';
const COMET_ID = 'Metadata/Items/Gems/SkillGemComet';
const UNKNOWN_SKILL_ID = 'Metadata/Items/Gems/SkillGemOfAnotherVersion';

/** Takes the tab mounted off the page. */
function unmountTab(): void {
	unmountEveryComponent();
	document.body.replaceChildren();
}

afterEach(() => {
	unmountTab();
});

/**
 * The skills of the build: Boneshatter with Brutality, then Cast on Critical with Comet and
 * Brutality, new at 59 with them, and a skill of another version without a support; Brutality new
 * on Boneshatter at 61.
 */
function skillsAt(level: number): ShownSkills {
	return {
		skills: [
			shownSkill(BONESHATTER_ID, [shownSupport(BRUTALITY_ID, { isNew: level === 61 })]),
			shownSkill(
				CAST_ON_CRITICAL_ID,
				[
					shownSupport(COMET_ID, { isNew: level === 59 }),
					shownSupport(BRUTALITY_ID, { isNew: level === 59 })
				],
				{ isNew: level === 59 }
			),
			shownSkill(UNKNOWN_SKILL_ID)
		]
	};
}

/**
 * The tab at this level, alone on the page, the game data of the page loaded, in a window of this
 * width.
 */
async function tabAt(level: number, windowWidth = 960): Promise<HTMLElement> {
	unmountTab();
	await pageGameData.load();
	const target = tabRoom({ width: windowWidth });
	mountForTest(SkillsTab, {
		target,
		props: { build: { kept: keptInTests({ skillsAt }) }, level }
	});
	flushSync();
	return target;
}

/** Each card: the name of its skill, then the words of each line of its body. */
function cardsOf(tab: HTMLElement): [string, string[]][] {
	return [...tab.querySelectorAll('.card')].map((card) => [
		card.querySelector('.head h2')?.textContent ?? '',
		[...card.querySelectorAll('.body .line')].map((line) =>
			line.textContent.replace(/\s+/g, ' ').trim()
		)
	]);
}

describe('the Skills tab', () => {
	it('has a card per skill at the level, in the order of the file, its supports written out', async () => {
		const tab = await tabAt(40);

		expect(
			[...tab.querySelectorAll('h2')].map((title) => title.textContent),
			'the name of each skill a title, for a screen reader going from one to the next'
		).toEqual(['Boneshatter', 'Cast on Critical', 'SkillGemOfAnotherVersion']);

		expect(cardsOf(tab)).toEqual([
			['Boneshatter', ['Brutality I']],
			['Cast on Critical', ['Brutality I', '↳ Comet']],
			['SkillGemOfAnotherVersion', []]
		]);
		expect(tab.querySelectorAll('.card')[2]?.querySelector('.body')).toBeNull();
	});

	it('draws the head of a skill on its lighter shade, its body darker than the page', async () => {
		const tab = await tabAt(40);
		const card = tab.querySelector('.card') ?? tab;
		const head = card.querySelector('.head') ?? tab;

		expect([head, card].map((part) => getComputedStyle(part).backgroundColor)).toEqual([
			backgroundOf('var(--skill-head)'),
			backgroundOf('var(--card-body)')
		]);
	});

	it('shows the icon of a skill as its badge, loaded from the static files', async () => {
		const tab = await tabAt(40);
		const badge = tab.querySelector<HTMLImageElement>('.card .badge');

		expect(badge?.getAttribute('src')).toBe(
			`/${gemIconFolder(GAME_VERSION)}/4k-bruteboneshatter.webp`
		);
		await badge?.decode();
		expect([badge?.naturalWidth, badge?.getBoundingClientRect().width]).toEqual([88, 32]);
	});

	it('marks the gem of a skill without an icon in the place of its badge', async () => {
		const tab = await tabAt(40);
		const unknownCard = tab.querySelectorAll('.card')[2];

		expect(unknownCard?.querySelector('.badge')).toBeNull();
		expect(unknownCard?.querySelector('.badge-mark .unknown-mark')?.textContent).toBe('?');
	});

	it('marks the skill a spirit gem triggers with the icon of its gem, never a badge, after « ↳ »', async () => {
		const tab = await tabAt(40);
		const triggered = tab.querySelector('.triggered');

		expect(triggered?.querySelector('.hook')?.textContent).toBe('↳');
		expect(gemMarkIn(triggered)).toBe('icon 4k-sorceresscomet.webp');
		expect(triggered?.querySelector('.badge')).toBeNull();
	});

	it('tags a skill new at the level on its card and sweeps its title, and says « New » after a support new', async () => {
		const tab = await tabAt(59);
		const [boneshatter, castOnCritical] = tab.querySelectorAll('.card');

		expect(castOnCritical?.classList).toContain('is-new');
		expect(castOnCritical?.querySelector('.new-tag')?.textContent).toBe('New');
		expect(castOnCritical?.querySelectorAll('.line .new')).toHaveLength(2);
		expect(boneshatter?.querySelector('.new-tag, .new')).toBeNull();
		const title = castOnCritical?.querySelector('.head h2');
		expect(title?.getAnimations().map((animation) => animation.constructor.name)).toEqual([
			'CSSAnimation'
		]);

		const later = await tabAt(61);
		expect(later.querySelector('.card .line .new')?.textContent).toBe('New');
		expect(later.querySelector('.is-new')).toBeNull();
	});

	it('sweeps no title when the system asks for less motion', async () => {
		await commands.setMotion('reduce');
		const tab = await tabAt(59);

		expect(tab.querySelector('.is-new .head h2')?.getAnimations()).toEqual([]);
	});

	it('lays the cards in three columns, and in four of 1,280 pixels at most from a window of 1,600', async () => {
		const columnsAt = async (windowWidth: number) => {
			const cards = (await tabAt(40, windowWidth)).querySelector('.cards');
			const style = cards === null ? undefined : getComputedStyle(cards);
			return [style?.columnCount, style?.paddingLeft, style?.paddingRight];
		};

		expect(await columnsAt(960)).toEqual(['3', '20px', '20px']);
		expect(await columnsAt(1599)).toEqual(['3', '20px', '20px']);
		expect(await columnsAt(1600)).toEqual(['4', '160px', '160px']);
		expect(await columnsAt(1920)).toEqual(['4', '320px', '320px']);
	});

	it('takes the height of its room, never less than the least of a tab, scrolling inside, on the colour of the side column', async () => {
		const room = await tabAt(59);
		const scroller = room.querySelector<HTMLElement>('.skills-tab');
		if (scroller === null) {
			throw new Error('no .skills-tab');
		}
		expect([...heightsInRooms(room, scroller), getComputedStyle(scroller).backgroundColor]).toEqual(
			[640, 120, true, 2000, tokenColour('--side-column')]
		);
	});
});
