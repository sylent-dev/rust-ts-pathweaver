<!-- The panel of the passive tree (specs.md, Window layout, the tree; js/overview.js of the
     mock-up, treePanel): the tree in the shade of the level band, on the graph paper of the
     blocks, in the whole room its parent gives it, beside the right column of the Overview and
     alone on the Tree tab, its controls over it. Empty while the game data load, and when they
     couldn't.
     Its parent may draw its right edge (--tree-panel-edge, none by default): the line between the
     tree and the column of the Overview. -->
<script lang="ts">
	import { loadedGameData, pageGameData } from '#lib/page/game-data.svelte.ts';
	import TreeCanvas from './TreeCanvas.svelte';
	import TreeControls from './TreeControls.svelte';

	pageGameData.startLoad();

	const tree = $derived(loadedGameData(pageGameData.state)?.passiveTree);

	/** The canvas the controls zoom, none while it isn't shown. */
	let treeCanvas = $state<TreeCanvas>();
</script>

<div class="tree-panel graph-paper">
	{#if tree !== undefined}
		<TreeCanvas {tree} bind:this={treeCanvas} />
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
