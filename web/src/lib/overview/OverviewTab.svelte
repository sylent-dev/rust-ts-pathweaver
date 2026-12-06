<!-- The Overview tab (specs.md, Window layout; js/overview.js of the mock-up): the tree, and beside
     it the right column of 330 pixels, a line between the two. -->
<script lang="ts">
	import type { ReadBuild } from '#lib/core.ts';
	import TreePanel from '#lib/tree/TreePanel.svelte';
	import SideColumn from './SideColumn.svelte';

	interface Props {
		build: Pick<ReadBuild, 'kept' | 'ascendancy' | 'levels' | 'totals'>;
		/** The level shown. */
		level: number;
	}

	let { build, level }: Props = $props();
</script>

<div class="overview">
	<TreePanel {build} {level} />
	<SideColumn {build} {level} />
</div>

<style>
	.overview {
		display: flex;
		height: var(--build-tab-height);
		--tree-panel-edge: var(--border-width) solid var(--divider);
	}
</style>
