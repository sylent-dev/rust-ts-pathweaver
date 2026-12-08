<!-- The home page: the first visit, where .build files are dropped or chosen, or the JSON of a
     build pasted, and read by the core in Rust; once one opens, the two bands, the site above the
     open builds, the notice of the files refused between them, and under them the page of the
     build shown, or the library, shown by My library while builds are open. Nothing but the page
     itself while the open builds of the last visit open again. -->
<script lang="ts">
	import OpenBuildsBand from '#lib/bands/OpenBuildsBand.svelte';
	import SiteBand from '#lib/bands/SiteBand.svelte';
	import BuildPage from '#lib/build/BuildPage.svelte';
	import { loadCore } from '#lib/core.ts';
	import FirstVisitPage from '#lib/home/FirstVisitPage.svelte';
	import { t } from '#lib/i18n.ts';
	import { lastVisit } from '#lib/library/last-visit.svelte.ts';
	import LibraryPage from '#lib/library/LibraryPage.svelte';
	import RefusedNotice from '#lib/notices/RefusedNotice.svelte';
	import { openBuilds } from '#lib/page/open-builds.svelte.ts';
	import { opening } from '#lib/page/opening.svelte.ts';

	/** Loaded at once, so that the first files dropped don't wait for it. */
	const core = loadCore();

	let buildsBand: OpenBuildsBand | undefined = $state();

	/** The library, while builds are open and none is shown. */
	const isLibraryShown = $derived(openBuilds.current === undefined && openBuilds.all.length > 0);

	/** Closes the notice of the files refused, the keyboard on the tab of the build shown. */
	function closeRefusedNotice(): void {
		opening.dismissRefused();
		void buildsBand?.focusShownTab();
	}
</script>

<svelte:head>
	<title>{t('app-page-title')}</title>
</svelte:head>

{#if openBuilds.current !== undefined || isLibraryShown}
	<div class="with-bands">
		<SiteBand />
		<!-- Drawn again for each drop that refuses files, so that a screen reader says it again; under the
		     band of the site, so that a tab always touches the page it shows. -->
		{#if opening.refused.length > 0}
			{#key opening.refused}
				<RefusedNotice refused={opening.refused} onclose={closeRefusedNotice} />
			{/key}
		{/if}
		<OpenBuildsBand bind:this={buildsBand} />
		{#if openBuilds.current === undefined}
			<LibraryPage />
		{:else}
			<BuildPage build={openBuilds.current} />
		{/if}
	</div>
{:else if !lastVisit.isReopening}
	<FirstVisitPage {core} />
{/if}

<style>
	/* The whole height of the window, the page under the bands taking what they leave; in a layer of
	   its own, which the foot of the library lays its shade and its paper in (SiteFoot.svelte). */
	.with-bands {
		isolation: isolate;
		display: flex;
		flex-direction: column;
		min-height: 100vh;
	}
</style>
