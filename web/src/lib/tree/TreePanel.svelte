<!-- The panel of the passive tree (specs.md, Window layout, the tree; js/overview.js of the
     mock-up, treePanel): the tree in the shade of the level band, on the graph paper of the
     blocks, in the whole room its parent gives it, beside the right column of the Overview and
     alone on the Tree tab, its controls over it: the tree of the build shown, at its level. Empty
     while the game data load, and when they couldn't.
     Its parent may draw its right edge (--tree-panel-edge, none by default): the line between the
     tree and the column of the Overview. -->
<script lang="ts">
	import type { ReadBuild } from '#lib/core.ts';
	import { loadedGameData, pageGameData } from '#lib/page/game-data.svelte.ts';
	import TreeCanvas from './TreeCanvas.svelte';
	import TreeControls from './TreeControls.svelte';

	interface Props {
		build: Pick<ReadBuild, 'kept'>;
		/** The level shown. */
		level: number;
	}

	let { build, level }: Props = $props();

	pageGameData.startLoad();

	const tree = $derived(loadedGameData(pageGameData.state)?.passiveTree);
	/** What the tree draws for the build, read once for the build and the tree. */
	const drawn = $derived(tree === undefined ? undefined : build.kept.drawnTree(tree.kept));
	const atLevel = $derived(tree === undefined ? undefined : build.kept.treeAt(tree.kept, level));

	/** The canvas the controls zoom, none while it isn't shown. */
	let treeCanvas = $state<TreeCanvas>();
</script>

<div class="tree-panel graph-paper">
	{#if tree !== undefined && drawn !== undefined && atLevel !== undefined}
		<TreeCanvas {tree} {drawn} {atLevel} bind:this={treeCanvas} />
		<TreeControls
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
