<!-- The Tree tab (specs.md, Window layout; js/tree-tab.js of the mock-up): the tree in the whole
     window, without the right column, as high as the Overview. -->
<script lang="ts">
	import TreePanel from './TreePanel.svelte';
</script>

<div class="tree-tab">
	<TreePanel />
</div>

<style>
	.tree-tab {
		display: flex;
		height: var(--build-tab-height);
	}
</style>
