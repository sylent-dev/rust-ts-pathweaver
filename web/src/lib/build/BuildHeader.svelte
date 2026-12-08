<!-- The header of a build (specs.md, Window layout: the page of a build; 2f of the mock-up): its
     portrait on the left, square, the full height of the header, as in the tabs of the band above;
     its name; « by author · ascendancy class », the class in a darker grey. An ascendancy the game
     data don't know is its id, as the file writes it; a build without one has its square empty,
     since a .build file names no class. On its right, when the build has warnings, « N warnings »
     in the yellow of the sticky note « ? », the full height of the header, which shows the About
     tab scrolled to them, 28 pixels before the file of the build, to download, whose box opens
     under it. -->
<script lang="ts">
	import { flushSync, onDestroy } from 'svelte';
	import { ABOUT_TAB_ID } from '#lib/about/AboutTab.svelte';
	import type { ReadBuild } from '#lib/core.ts';
	import BuildFile from '#lib/download/BuildFile.svelte';
	import DownloadBox from '#lib/download/DownloadBox.svelte';
	import { t } from '#lib/i18n.ts';
	import { shownTab } from '#lib/page/build-tab.svelte.ts';
	import { pageGameData } from '#lib/page/game-data.svelte.ts';
	import { asksForLessMotion } from '#lib/page/less-motion.svelte.ts';
	import { popup } from '#lib/page/popup.svelte.ts';
	import { pageWarningsPanelContent } from '#lib/warnings/warning-lines.ts';
	import { WARNINGS_PANEL_ID } from '#lib/warnings/WarningsPanel.svelte';
	import BuildByline from './BuildByline.svelte';
	import BuildName from './BuildName.svelte';
	import BuildPortrait from './BuildPortrait.svelte';
	import { pageAscendancy, SMALL_PORTRAIT_SIDE } from './named-ascendancy.ts';

	interface Props {
		build: ReadBuild;
	}

	let { build }: Props = $props();

	// The game data of the page: without them, the ascendancy is named by its id.
	pageGameData.startLoad();

	const ascendancy = $derived(pageAscendancy(build.ascendancy, SMALL_PORTRAIT_SIDE));
	// The box of Download .build hangs from the header: it goes with it.
	onDestroy(() => popup.closeIfOpen('download-box'));

	// The count of the panel of the About tab, read from the same lines.
	const warningCount = $derived(pageWarningsPanelContent(build).warningCount);

	/**
	 * Shows the About tab, scrolled to its warnings, at once when the system asks for less motion,
	 * and gives them the focus, so that the keyboard and a screen reader go on from there. The
	 * panel is drawn first (`flushSync`): from another tab, it isn't in the page yet. The tab
	 * scrolls alone: `scrollIntoView` would scroll the page too, the bands and this header out of
	 * the window when it is lower than the page.
	 */
	function showWarnings(): void {
		shownTab.show('about');
		flushSync();
		const aboutTab = document.getElementById(ABOUT_TAB_ID);
		const warningsPanel = document.getElementById(WARNINGS_PANEL_ID);
		if (aboutTab === null || warningsPanel === null) {
			return;
		}
		const panelTopInTheTab =
			warningsPanel.getBoundingClientRect().top -
			aboutTab.getBoundingClientRect().top +
			aboutTab.scrollTop;
		// The gap over the panel, written once, in its style.
		const gapOverThePanel = Number.parseFloat(getComputedStyle(warningsPanel).scrollMarginTop);
		aboutTab.scrollTo({
			top: panelTopInTheTab - gapOverThePanel,
			behavior: asksForLessMotion.current ? 'instant' : 'smooth'
		});
		warningsPanel.focus({ preventScroll: true });
	}
</script>

<header class="header graph-paper">
	<BuildPortrait {ascendancy} sidePixels={66} />
	<div class="text">
		<h1 class="name title-font"><BuildName name={build.name} /></h1>
		<p class="by"><BuildByline author={build.author} {ascendancy} /></p>
	</div>
	{#if warningCount > 0}
		<button type="button" class="warning-count" onclick={showWarnings}>
			{t('warnings-title', { count: warningCount })}
		</button>
	{/if}
	<BuildFile {build} />
	{#if popup.isOpen('download-box')}
		<DownloadBox />
	{/if}
</header>

<style>
	/* 66 pixels, on the graph paper of the page. */
	/* The box of Download .build hangs from it, over the level band (4), whose shadow falls on the
	   tabs. */
	.header {
		position: relative;
		z-index: 5;
		display: flex;
		align-items: center;
		gap: 14px;
		height: 66px;
		padding: 0 16px 0 0;
		border-bottom: var(--border-width) solid var(--divider);
	}

	.text {
		flex: 1;
		min-width: 0;
	}

	.name {
		margin: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: var(--title-size);
		line-height: 1.25;
	}

	/* « 18 warnings » in words in the yellow of the sticky note, on that yellow at 12 % (20 % on
	   hover), the full height of the header, 20 pixels on each side of its words, without an icon
	   (2k4, 2k5, the owner, 2026-11-21), 28 pixels before the file. */
	.warning-count {
		flex: none;
		align-self: stretch;
		margin-right: 14px;
		padding: 0 20px;
		border: none;
		border-radius: 0;
		background: color-mix(in srgb, var(--unknown-note) 12%, transparent);
		color: var(--unknown-note);
		font: inherit;
		font-size: var(--size-body);
		font-weight: 600;
		cursor: pointer;
		transition: background-color var(--hover-fade);
	}

	.warning-count:hover {
		background: color-mix(in srgb, var(--unknown-note) 20%, transparent);
	}

	.by {
		margin: 2px 0 0;
		min-height: 1lh;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: var(--weak);
		font-size: var(--size-body);
		/* The class, a grey a little darker than the rest of the line: the weak grey over the page. */
		--class-colour: color-mix(in srgb, var(--weak) 70%, var(--page));
	}
</style>
