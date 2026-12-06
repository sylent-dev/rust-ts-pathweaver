<!-- The panel of the passive tree (specs.md, Window layout, the tree; js/overview.js of the
     mock-up, treePanel): the tree in the shade of the level band, on the graph paper of the
     blocks, in the whole room its parent gives it, beside the right column of the Overview and
     alone on the Tree tab, its controls over it: the tree of the build shown, at its level, over
     the portrait of its ascendancy, its legend at the top. Empty while the game data load, and when they couldn't.
     Its parent may draw its right edge (--tree-panel-edge, none by default): the line between the
     tree and the column of the Overview. -->
<script lang="ts">
	import type { ReadBuild } from '#lib/core.ts';
	import type { PortraitSide } from '#lib/game-data/format.ts';
	import { loadedGameData, pageGameData } from '#lib/page/game-data.svelte.ts';
	import { shownWeaponSet } from '#lib/page/weapon-set.svelte.ts';
	import TreeCanvas from './TreeCanvas.svelte';
	import TreeControls from './TreeControls.svelte';
	import TreeLegend from './TreeLegend.svelte';

	interface Props {
		build: Pick<ReadBuild, 'kept' | 'ascendancy' | 'levels'>;
		/** The level shown. */
		level: number;
	}

	let { build, level }: Props = $props();

	/**
	 * The side of the portrait under the tree: the largest, about 300 pixels across in the
	 * Overview (specs.md, Passive tree), more in the Tree tab and once zoomed.
	 */
	const PORTRAIT_SIDE: PortraitSide = 520;

	pageGameData.startLoad();

	const gameData = $derived(loadedGameData(pageGameData.state));
	const tree = $derived(gameData?.passiveTree);
	const portraitAddress = $derived(
		build.ascendancy === undefined ? undefined : gameData?.portrait(build.ascendancy, PORTRAIT_SIDE)
	);
	/**
	 * The build kept in the core, the same object while the build is shown: what depends on it
	 * isn't read again when the list of the open builds changes around it.
	 */
	const kept = $derived(build.kept);
	/** What the tree draws for the build, read once for the build and the tree. */
	const drawn = $derived(tree === undefined ? undefined : kept.drawnTree(tree.kept));
	const atLevel = $derived(tree === undefined ? undefined : kept.treeAt(tree.kept, level));

	/** The canvas the controls zoom, none while it isn't shown. */
	let treeCanvas = $state<TreeCanvas>();
</script>

<div class="tree-panel graph-paper">
	{#if tree !== undefined && drawn !== undefined && atLevel !== undefined}
		<TreeCanvas
			{tree}
			{drawn}
			{atLevel}
			{portraitAddress}
			shownSet={shownWeaponSet.current}
			bind:this={treeCanvas}
		/>
		<TreeLegend {level} isSnapshot={build.levels.isSnapshot} />
		<TreeControls
			pointsSpent={atLevel.pointsSpent}
			onzoomout={() => treeCanvas?.zoomByAClick('out')}
			onzoomin={() => treeCanvas?.zoomByAClick('in')}
			onfit={() => treeCanvas?.fit()}
		/>
	{/if}
</div>

<style>
	/* The box its canvas fills. */
	.tree-panel {
		position: relative;
		flex: 1;
		min-width: 0;
		background: var(--tree-surface);
		border-right: var(--tree-panel-edge, none);
	}
</style>
