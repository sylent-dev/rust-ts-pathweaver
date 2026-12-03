<!-- The Overview tab (specs.md, Window layout; js/overview.js of the mock-up): the tree, and beside
     it the right column of 330 pixels. The place of the tree stays empty until it is drawn (5). -->
<script lang="ts">
	import type { ReadBuild } from '#lib/core.ts';
	import SideColumn from './SideColumn.svelte';

	interface Props {
		build: Pick<ReadBuild, 'kept' | 'levels' | 'totals'>;
		/** The level shown. */
		level: number;
	}

	let { build, level }: Props = $props();
</script>

<div class="overview">
	<div class="tree"></div>
	<SideColumn {build} {level} />
</div>

<style>
	.overview {
		display: flex;
		height: var(--build-tab-height);
	}

	.tree {
		flex: 1;
		min-width: 0;
		background: var(--tree-surface);
		border-right: var(--border-width) solid var(--divider);
	}
</style>
