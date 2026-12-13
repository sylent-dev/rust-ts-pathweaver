// The panel of the tabs (BuildTabPanel.svelte) mounted by the browser tests, following the build
// the page shows, as the page does.

import { flushSync } from 'svelte';
import { page } from 'vitest/browser';
import type { ReadBuild } from '#lib/core.ts';
import { mountForTest } from '#lib/mounted-components.test-helper.ts';
import { openBuilds } from '#lib/page/open-builds.svelte.ts';
import BuildTabPanel from './BuildTabPanel.svelte';

/** Mounts the panel of the tabs in this place, following the build the page shows. */
export function mountTabPanelOfTheBuildShown(target: HTMLElement): void {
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
}

/** The panel of the tabs of the build shown, in a page this many pixels wide, this build open. */
export async function tabPanelOf(build: ReadBuild, widthPixels: number): Promise<HTMLElement> {
	await page.viewport(widthPixels, 800);
	openBuilds.open(build);
	const target = document.createElement('div');
	target.style.cssText = `position: absolute; left: 0; top: 0; width: ${String(widthPixels)}px;`;
	document.body.append(target);
	mountTabPanelOfTheBuildShown(target);
	return target;
}
