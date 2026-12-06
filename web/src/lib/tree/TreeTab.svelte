<!-- The Tree tab (specs.md, Window layout; js/tree-tab.js of the mock-up): the tree of the build
     in the whole window, without the right column, as high as the Overview. -->
<script lang="ts">
	import type { ReadBuild } from '#lib/core.ts';
	import TreePanel from './TreePanel.svelte';

	interface Props {
		build: Pick<ReadBuild, 'kept' | 'ascendancy' | 'levels'>;
		/** The level shown. */
		level: number;
	}

	let { build, level }: Props = $props();
</script>

<div class="tree-tab">
	<TreePanel {build} {level} />
</div>

<style>
	.tree-tab {
		display: flex;
		height: var(--build-tab-height);
	}
</style>
