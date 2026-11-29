// The right column of the Overview in a real browser: the rows of the skills at the level, named
// from the game data, the skill a spirit gem triggers under it, and the title that leads to the
// Skills tab.

import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import type { ShownSkills, ShownSupport } from '#lib/core.ts';
import { shownTab } from '#lib/page/build-tab.svelte.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { keptInTests } from '#lib/page/opened-build.test-helper.ts';
import '#lib/style/tokens.css';
import SideColumn from './SideColumn.svelte';

const BONESHATTER_ID = 'Metadata/Items/Gems/SkillGemBoneshatter';
const BRUTALITY_ID = 'Metadata/Items/Gems/SupportGemBrutality';
const CAST_ON_CRITICAL_ID = 'Metadata/Items/Gems/SkillGemCastOnCritical';
const COMET_ID = 'Metadata/Items/Gems/SkillGemComet';
const UNKNOWN_SUPPORT_ID = 'Metadata/Items/Gems/SupportGemOfAnotherVersion';
const EVERY_LEVEL = { first: 1, last: 100 };

let mountedColumn: ReturnType<typeof mount> | undefined;

afterEach(() => {
	if (mountedColumn !== undefined) {
		void unmount(mountedColumn);
		mountedColumn = undefined;
	}
	document.body.replaceChildren();
	shownTab.show('overview');
});

const support = (id: string): ShownSupport => ({
	id,
	levels: EVERY_LEVEL,
	note: undefined,
	isNew: false
});

/** The skills of the build at each level: Boneshatter alone before 59, then Cast on Critical too. */
function skillsAt(level: number): ShownSkills {
	const skill = (id: string, supports: ShownSupport[]) => ({
		id,
		levels: EVERY_LEVEL,
		note: undefined,
		isNew: false,
		supports
	});
	const boneshatter = skill(BONESHATTER_ID, [support(BRUTALITY_ID), support(UNKNOWN_SUPPORT_ID)]);
	const castOnCritical = skill(CAST_ON_CRITICAL_ID, [support(COMET_ID), support(BRUTALITY_ID)]);
	return { skills: level < 59 ? [boneshatter] : [boneshatter, castOnCritical] };
}

/** The column of the build at this level, the game data of the page loaded. */
async function columnAt(level: number): Promise<HTMLElement> {
	await pageGameData.load();
	const target = document.createElement('div');
	document.body.append(target);
	const kept = keptInTests(undefined, skillsAt);
	mountedColumn = mount(SideColumn, { target, props: { build: { kept }, level } });
	flushSync();
	return target;
}

/** Each row: its words, and the names of the supports it marks at the right. */
function rowsOf(column: HTMLElement): [string, string[]][] {
	return [...column.querySelectorAll('li')].map((row) => [
		row.querySelector('.name')?.textContent ?? '',
		[...row.querySelectorAll('.support-gem')].map((mark) => mark.getAttribute('aria-label') ?? '')
	]);
}

describe('the right column of the Overview', () => {
	it('has a row per skill at the level, named from the game data, its supports marked at the right', async () => {
		const column = await columnAt(58);

		expect(rowsOf(column)).toEqual([
			['Boneshatter', ['Brutality I', 'SupportGemOfAnotherVersion']]
		]);
		expect(column.querySelectorAll('.support-gem svg')).toHaveLength(1);
		expect(column.querySelector('.support-gem .unknown-mark')?.textContent).toBe('?');
	});

	it('puts the skill a spirit gem triggers in a row of its own under it, after « ↳ »', async () => {
		const column = await columnAt(59);

		expect(rowsOf(column)).toEqual([
			['Boneshatter', ['Brutality I', 'SupportGemOfAnotherVersion']],
			['Cast on Critical', ['Brutality I']],
			['Comet', []]
		]);
		const cometRow = column.querySelectorAll('li')[2];
		expect(cometRow?.classList).toContain('is-triggered');
		expect(cometRow?.querySelector('.hook')?.textContent).toBe('↳');
	});

	it('leads to the Skills tab by its title', async () => {
		const column = await columnAt(59);

		column.querySelector<HTMLButtonElement>('.title button')?.click();

		expect(shownTab.current).toBe('skills');
	});
});
