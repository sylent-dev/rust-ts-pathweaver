<!-- The level band of the page of a build (specs.md, Window layout; L6 of the mock-up), 84 pixels
     in the darker shade of the bands: the level shown in its box, the column of ◀, « N changes »
     and ▶, then the track of the levels the build covers. The level is that of the build shown, kept
     by the state of the page (open-builds.svelte.ts); while the cursor is dragged, the box counts
     the level under it, and the column, which still says the level left, fades. « N changes »
     opens the window of what changes at the level. -->
<script lang="ts">
	import { onDestroy } from 'svelte';
	import type { ReadBuild } from '#lib/core.ts';
	import { t } from '#lib/i18n.ts';
	import { pageGameData } from '#lib/page/game-data.svelte.ts';
	import { openBuilds } from '#lib/page/open-builds.svelte.ts';
	import { popup, popupArea } from '#lib/page/popup.svelte.ts';
	import { levelsAlongTheTree } from './along-the-tree.ts';
	import LevelChanges from './LevelChanges.svelte';
	import LevelSteps from './LevelSteps.svelte';
	import LevelTrack from './LevelTrack.svelte';

	interface Props {
		build: ReadBuild;
	}

	let { build }: Props = $props();

	/** The level shown: the highest the build covers until the state has its own. */
	const level = $derived(openBuilds.levelOf(build));
	/** Its levels, the count of their changes corrected once the tree of the game data comes. */
	const levels = $derived(levelsAlongTheTree(build, pageGameData.state));

	let track = $state<LevelTrack>();
	/** The level the cursor is dragged to, counting in the box; none at rest. */
	let draggedLevel = $state<number>();

	// Its band gone, the window of « N changes » would stay open with nothing to close it from.
	onDestroy(() => popup.closeIfOpen('level-changes'));
</script>

<!-- The window of « N changes » belongs to the whole band: ◀ ▶ and the track move the level under
     it without closing it. -->
<div class="band graph-paper" {...popupArea('level-changes')}>
	<div class="now">
		<span class="caption label">{t('level')}</span>
		<span class="number">{draggedLevel ?? level}</span>
	</div>
	<LevelSteps
		{levels}
		{level}
		isStale={draggedLevel !== undefined}
		previous={openBuilds.stepBeside('previous')}
		next={openBuilds.stepBeside('next')}
		ongo={(goesTo) => {
			openBuilds.showLevel(goesTo);
			track?.focusCursor();
		}}
	/>
	<LevelTrack bind:this={track} {levels} {level} ondrag={(dragged) => (draggedLevel = dragged)} />
	{#if popup.isOpen('level-changes') && !build.levels.isSnapshot}
		<LevelChanges {build} {level} />
	{/if}
</div>

<style>
	/* A light shadow under it, over the tabs, 6 pixels of blur (2h, the owner, 2026-11-19). */
	.band {
		position: relative;
		z-index: 4;
		display: flex;
		align-items: center;
		height: 84px;
		padding-right: 18px;
		background: var(--band-image), var(--shade-deep);
		color: var(--on-band);
		font-size: var(--size-body);
		box-shadow: 0 1px 6px var(--shadow-colour);
	}

	/* « LEVEL » over the number, the group centred in its box both ways, each trimmed to the height
	   of its capitals and figures, so that the centre is that of their ink. */
	.now {
		flex: none;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 7px;
		width: 124px;
		height: 100%;
	}

	/* Its spacing after its last letter too, given back on the left, so that the word sits in the
	   middle. */
	.label {
		padding-left: 0.12em;
		line-height: 1;
		text-box: trim-both cap alphabetic;
	}

	.number {
		margin-right: 0.05em;
		font: 800 58px/1 var(--brand-font);
		text-box: trim-both cap alphabetic;
		letter-spacing: -0.05em;
		font-variant-numeric: tabular-nums;
	}
</style>
