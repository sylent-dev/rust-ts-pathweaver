// The window of « N changes » in a real browser: opened from the level band, its lines read from
// the build kept in the core, replaced as the level moves under it.

import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { commands, page } from 'vitest/browser';
import type { LevelChange, ReadBuild } from '#lib/core.ts';
import { openBuilds } from '#lib/page/open-builds.svelte.ts';
import { openedBuild } from '#lib/page/opened-build.test-helper.ts';
import { popup } from '#lib/page/popup.svelte.ts';
import '#lib/style/tokens.css';
import '#lib/style/base.css';
import LevelBand from './LevelBand.svelte';

let shown: ReturnType<typeof mount> | undefined;

afterEach(async () => {
	await commands.setMotion('no-preference');
	if (shown !== undefined) {
		void unmount(shown);
		shown = undefined;
	}
	for (const build of openBuilds.all) {
		openBuilds.close(build.contentKey);
	}
	popup.close();
});

/** What changes at 30 and at 60, the markers of the build; nothing at 45, between them. */
const CHANGES: Record<number, LevelChange[]> = {
	30: [
		{ kind: 'skillAdded', id: 'Metadata/Items/Gems/SkillGemSpark', supports: 2 },
		{ kind: 'passivesTaken', weaponSet: 'first', passives: 12 },
		{
			kind: 'hintReplaced',
			hint: { slot: 'BodyArmour1', item: { kind: 'named', name: 'Sacramental Robe' } },
			before: { kind: 'named', name: 'Wyrmscale Coat' }
		}
	],
	60: [{ kind: 'skillNoteChanged', id: 'Metadata/Items/Gems/SkillGemSpark' }]
};

/** A build that changes at 30 and at 60, kept in a core that gives the changes above. */
const build: ReadBuild = {
	...openedBuild('Changes', [30, 60]),
	levels: {
		lowest: 1,
		highest: 100,
		markers: [30, 60],
		changeCounts: [
			{ level: 30, changes: 3 },
			{ level: 60, changes: 1 }
		],
		isSnapshot: false
	},
	kept: { changesAt: (level) => ({ changes: CHANGES[level] ?? [] }), free: () => {} }
};

/** The band of the build opened and shown at a level, at 960 pixels as the narrowest page. */
async function bandAt(level: number): Promise<void> {
	await page.viewport(960, 800);
	openBuilds.open(build);
	openBuilds.showLevel(level);
	shown = mount(LevelBand, { target: document.body, props: { build } });
	flushSync();
}

/** The window, none while it is closed. */
function changesWindow(): HTMLElement | null {
	return document.querySelector<HTMLElement>('[role="dialog"]');
}

/** What the window says: its title, then its lines, each as its words. */
function windowWords(): string[] {
	const parts = changesWindow()?.querySelectorAll('.title, li') ?? [];
	return [...parts].map((part) => part.textContent.replaceAll(/\s+/g, ' ').trim());
}

describe('the window of « N changes »', () => {
	it('opens under « N changes », its title and a line a change, the names from the game data', async () => {
		await bandAt(30);

		await page.getByRole('button', { name: '3 changes' }).click();

		await expect
			.element(page.getByRole('button', { name: '3 changes' }))
			.toHaveAttribute('aria-expanded', 'true');
		await expect.element(page.getByText('Spark', { exact: true })).toBeVisible();
		expect(windowWords()).toEqual([
			'3 changes at 30',
			'+ Skill Spark with 2 supports',
			'+ Passive 12 passives of set I',
			'⇄ Gear Sacramental Robe Body · for Wyrmscale Coat'
		]);
	});

	it('stays open as the level moves, its lines replaced, unseen where nothing changes', async () => {
		await bandAt(30);
		await page.getByRole('button', { name: '3 changes' }).click();

		await page.getByRole('button', { name: 'Next marker, level 60' }).click();
		expect(windowWords()).toEqual(['1 change at 60', 'Note Spark new note']);
		expect(changesWindow()?.querySelector('.sign svg')).not.toBeNull();

		openBuilds.showLevel(45);
		flushSync();
		const unseen = changesWindow();
		expect(popup.isOpen('level-changes')).toBe(true);
		expect(unseen === null ? 'closed' : getComputedStyle(unseen).visibility).toBe('hidden');
	});

	it('closes with a second click on « N changes »', async () => {
		await bandAt(30);
		const changes = page.getByRole('button', { name: '3 changes' });

		await changes.click();
		await changes.click();

		expect(changesWindow()).toBeNull();
		await expect.element(changes).toHaveAttribute('aria-expanded', 'false');
	});

	it('hangs 3 pixels under the band, from the left edge of the column of the arrows, 440 pixels wide', async () => {
		// Without its pop, which grows it from a smaller size.
		await commands.setMotion('reduce');
		await bandAt(30);
		await page.getByRole('button', { name: '3 changes' }).click();
		const band = document.querySelector('.band')?.getBoundingClientRect();
		const column = document.querySelector('.steps')?.getBoundingClientRect();
		const window = changesWindow()?.getBoundingClientRect();

		expect([
			(window?.top ?? 0) - (band?.bottom ?? 0),
			(window?.left ?? 0) - (column?.left ?? 0),
			window?.width
		]).toEqual([3, 0, 440]);
	});
});
