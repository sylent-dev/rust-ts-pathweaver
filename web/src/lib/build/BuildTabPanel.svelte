<!-- The panel of the tab shown, under the row of the tabs (specs.md, Window layout): the Overview
     with its right column (4j), the Skills tab (4j3), the Tree tab (5b3), the Inventory tab (6g),
     the About tab (4g). -->
<script lang="ts">
	import AboutTab from '#lib/about/AboutTab.svelte';
	import type { ReadBuild } from '#lib/core.ts';
	import InventoryTab from '#lib/inventory/InventoryTab.svelte';
	import OverviewTab from '#lib/overview/OverviewTab.svelte';
	import SkillsTab from '#lib/skills/SkillsTab.svelte';
	import TreeTab from '#lib/tree/TreeTab.svelte';
	import { shownTab, tabName } from '#lib/page/build-tab.svelte.ts';
	import { openBuilds } from '#lib/page/open-builds.svelte.ts';

	interface Props {
		/** Its id, which the tabs name as what they show. */
		id: string;
		/** The build shown. */
		build: ReadBuild;
	}

	let { id, build }: Props = $props();

	const level = $derived(openBuilds.levelOf(build));
</script>

<section {id} class="panel" aria-label={tabName(shownTab.current)}>
	{#if shownTab.current === 'overview'}
		<!-- Drawn again for each build shown, so that the flash of what is new at a level never
		     lights up when another build is shown at another level. -->
		{#key build.contentKey}
			<OverviewTab {build} {level} />
		{/key}
	{:else if shownTab.current === 'skills'}
		<SkillsTab {build} {level} />
	{:else if shownTab.current === 'tree'}
		<!-- Drawn again for each build shown, as the Overview: another build opens framed on its
		     passives. -->
		{#key build.contentKey}
			<TreeTab {build} {level} />
		{/key}
	{:else if shownTab.current === 'inventory'}
		<!-- Drawn again for each build shown, as the Overview: the flash of a slot just chosen in one
		     build settles as the tab is left, never playing on the slot chosen in another. -->
		{#key build.contentKey}
			<InventoryTab {build} {level} />
		{/key}
	{:else if shownTab.current === 'about'}
		<AboutTab {build} />
	{/if}
</section>

<style>
	/* What the header and the row of the tabs leave, the tab shown taking all of it (.build-tab of
	   base.css). */
	.panel {
		flex: 1;
		display: flex;
		flex-direction: column;
	}
</style>
