// The Overview of the build shown in a real browser: drawn again for each build, so that nothing
// of one is carried to another.

import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import BuildTabPanel from '#lib/build/BuildTabPanel.svelte';
import type { ReadBuild, ShownChanges, ShownSkills } from '#lib/core.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { openBuilds } from '#lib/page/open-builds.svelte.ts';
import { keptInTests, openedBuild } from '#lib/page/opened-build.test-helper.ts';
import '#lib/style/tokens.css';

const BONESHATTER_ID = 'Metadata/Items/Gems/SkillGemBoneshatter';

let mountedPanel: ReturnType<typeof mount> | undefined;

afterEach(() => {
	if (mountedPanel !== undefined) {
		void unmount(mountedPanel);
		mountedPanel = undefined;
	}
	for (const build of openBuilds.all) {
		openBuilds.close(build.contentKey);
	}
	document.body.replaceChildren();
});

/** A build where Boneshatter comes at every level, so that every level has something new. */
function buildOfKey(contentKey: string): ReadBuild {
	const changesAt = (): ShownChanges => ({
		changes: [
			{
				kind: 'skillAdded',
				id: BONESHATTER_ID,
				supportCount: 0,
				authorNotes: { notes: [], more: 0 }
			}
		],
		more: 0
	});
	const skillsAt = (): ShownSkills => ({
		skills: [
			{
				id: BONESHATTER_ID,
				held: { since: { kind: 'theStart' }, until: undefined },
				note: undefined,
				isNew: true,
				supports: []
			}
		]
	});
	return { ...openedBuild(contentKey), kept: keptInTests(changesAt, skillsAt) };
}

/** The elements of the page that move. */
function moving(): Animation[] {
	return document.body.getAnimations({ subtree: true });
}

describe('the Overview of the build shown', () => {
	it('lights up nothing when another build is shown at another level', async () => {
		await pageGameData.load();
		const [first, second] = [buildOfKey('first'), buildOfKey('second')];
		openBuilds.open(first);
		openBuilds.showLevel(59);
		openBuilds.open(second);
		mountedPanel = mount(BuildTabPanel, {
			target: document.body,
			props: {
				id: 'panel',
				get build() {
					return openBuilds.shown ?? first;
				}
			}
		});
		flushSync();

		openBuilds.show('first');
		flushSync();

		expect(moving()).toEqual([]);
	});
});
