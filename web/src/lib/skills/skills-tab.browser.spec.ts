// The Skills tab in a real browser: a card per skill at the level, named from the game data, its
// icon as its badge, its supports written out, the skill a spirit gem triggers after « ↳ », what is
// new at the level, and its columns.

import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { commands } from 'vitest/browser';
import type { ShownSkills, ShownSupport, GemHeldLevels } from '#lib/core.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { keptInTests } from '#lib/page/opened-build.test-helper.ts';
import '#lib/style/base.css';
import '#lib/style/tokens.css';
import SkillsTab from './SkillsTab.svelte';

const BONESHATTER_ID = 'Metadata/Items/Gems/SkillGemBoneshatter';
const BRUTALITY_ID = 'Metadata/Items/Gems/SupportGemBrutality';
const CAST_ON_CRITICAL_ID = 'Metadata/Items/Gems/SkillGemCastOnCritical';
const COMET_ID = 'Metadata/Items/Gems/SkillGemComet';
const UNKNOWN_SKILL_ID = 'Metadata/Items/Gems/SkillGemOfAnotherVersion';
/** Held from the start to the last level, as most gems of these tests. */
const FROM_THE_START: GemHeldLevels = { since: { kind: 'theStart' }, until: undefined };

let mountedTab: ReturnType<typeof mount> | undefined;

/** Takes the tab mounted off the page. */
function unmountTab(): void {
	if (mountedTab !== undefined) {
		void unmount(mountedTab);
		mountedTab = undefined;
	}
	document.body.replaceChildren();
}

afterEach(async () => {
	await commands.setMotion('no-preference');
	unmountTab();
});

const support = (id: string, isNew = false): ShownSupport => ({
	id,
	held: FROM_THE_START,
	note: undefined,
	isNew
});
const skill = (id: string, supports: ShownSupport[], isNew = false) => ({
	id,
	held: FROM_THE_START,
	note: undefined,
	isNew,
	supports
});

/**
 * The skills of the build: Boneshatter with Brutality, then Cast on Critical with Comet and
 * Brutality, new at 59 with them, and a skill of another version without a support; Brutality new
 * on Boneshatter at 61.
 */
function skillsAt(level: number): ShownSkills {
	return {
		skills: [
			skill(BONESHATTER_ID, [support(BRUTALITY_ID, level === 61)]),
			skill(
				CAST_ON_CRITICAL_ID,
				[support(COMET_ID, level === 59), support(BRUTALITY_ID, level === 59)],
				level === 59
			),
			skill(UNKNOWN_SKILL_ID, [])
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
	const target = document.createElement('div');
	target.style.container = 'window / inline-size';
	target.style.width = `${windowWidth}px`;
	document.body.append(target);
	mountedTab = mount(SkillsTab, {
		target,
		props: { build: { kept: keptInTests(undefined, skillsAt) }, level }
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

	it('shows the icon of a skill as its badge, loaded from the static files', async () => {
		const tab = await tabAt(40);
		const badge = tab.querySelector<HTMLImageElement>('.card .badge');

		expect(badge?.getAttribute('src')).toBe('/game-data/0.5.5/gem-icons/4k-bruteboneshatter.webp');
		await badge?.decode();
		expect([badge?.naturalWidth, badge?.getBoundingClientRect().width]).toEqual([88, 32]);
	});

	it('marks the gem of a skill without an icon in the place of its badge', async () => {
		const tab = await tabAt(40);
		const unknownCard = tab.querySelectorAll('.card')[2];

		expect(unknownCard?.querySelector('.badge')).toBeNull();
		expect(unknownCard?.querySelector('.badge-mark .unknown-mark')?.textContent).toBe('?');
	});

	it('marks the skill a spirit gem triggers with its gem, never its icon, after « ↳ »', async () => {
		const tab = await tabAt(40);
		const triggered = tab.querySelector('.triggered');

		expect(triggered?.querySelector('.hook')?.textContent).toBe('↳');
		expect(triggered?.querySelector('svg')?.dataset.shape).toBe('hexagon');
		expect(triggered?.querySelector('img')).toBeNull();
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
});
