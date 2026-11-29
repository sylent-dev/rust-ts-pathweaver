<!-- The panel of the tab shown, under the row of the tabs (specs.md, Window layout): the Overview
     with its right column (4j), the Skills tab (4j3), the About tab (4g); the others empty until
     their views are built, the tree of the Overview and the Tree tab (5), the Inventory tab (6). -->
<script lang="ts">
	import AboutTab from '#lib/about/AboutTab.svelte';
	import type { ReadBuild } from '#lib/core.ts';
	import OverviewTab from '#lib/overview/OverviewTab.svelte';
	import SkillsTab from '#lib/skills/SkillsTab.svelte';
	import { shownTab } from '#lib/page/build-tab.svelte.ts';
	import { openBuilds } from '#lib/page/open-builds.svelte.ts';
	import { t } from '#lib/i18n.ts';

	interface Props {
		/** Its id, which the tabs name as what they show. */
		id: string;
		/** The build shown. */
		build: ReadBuild;
	}

	let { id, build }: Props = $props();

	const level = $derived(openBuilds.levelOf(build));
</script>

<section {id} class="panel" aria-label={t(`tab-${shownTab.current}`)}>
	{#if shownTab.current === 'overview'}
		<!-- Drawn again for each build shown, so that the flash of what is new at a level never
		     lights up when another build is shown at another level. -->
		{#key build.contentKey}
			<OverviewTab {build} {level} />
		{/key}
	{:else if shownTab.current === 'skills'}
		<SkillsTab {build} {level} />
	{:else if shownTab.current === 'about'}
		<AboutTab {build} />
	{/if}
</section>

<style>
	.panel {
		flex: 1;
	}
</style>
