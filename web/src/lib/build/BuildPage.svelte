<!-- The page of a build (specs.md, Window layout), from top to bottom: its header, the level band,
     the row of its tabs and the panel of the one shown. -->
<script lang="ts">
	import type { ReadBuild } from '#lib/core.ts';
	import LevelBand from '#lib/level/LevelBand.svelte';
	import BuildHeader from './BuildHeader.svelte';
	import BuildTabPanel from './BuildTabPanel.svelte';
	import BuildTabs from './BuildTabs.svelte';

	interface Props {
		build: ReadBuild;
	}

	let { build }: Props = $props();
</script>

<main class="build-page">
	<BuildHeader {build} />
	<!-- Drawn again for each build shown, so that its cursor never slides from the level of
	     another. -->
	{#key build.contentKey}
		<LevelBand {build} />
	{/key}
	<BuildTabs panelId="build-tab-panel" />
	<BuildTabPanel id="build-tab-panel" {build} />
</main>

<style>
	/* What the bands and the status bar leave of the height of the window, the panel of the tab taking what the
	   header and the row of the tabs leave. */
	.build-page {
		flex: 1;
		display: flex;
		flex-direction: column;
	}
</style>
