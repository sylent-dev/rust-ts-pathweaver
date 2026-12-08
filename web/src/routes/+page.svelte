<!-- The home page: the first visit, where .build files are dropped or chosen, or the JSON of a
     build pasted, and read by the core in Rust; once one opens, the two bands, the site above the
     open builds, the notice of the files refused between them, and under them the page of the
     build shown, or the library, once no build is shown and it holds builds, the status bar at the
     bottom of both. Nothing but the page
     itself while the open builds of the last visit open again, or while the library is read. -->
<script lang="ts">
	import { tick } from 'svelte';
	import OpenBuildsBand from '#lib/bands/OpenBuildsBand.svelte';
	import SiteBand from '#lib/bands/SiteBand.svelte';
	import StatusBar from '#lib/bands/StatusBar.svelte';
	import BuildPage from '#lib/build/BuildPage.svelte';
	import { loadCore } from '#lib/core.ts';
	import FirstVisitPage from '#lib/home/FirstVisitPage.svelte';
	import { t } from '#lib/i18n.ts';
	import { lastVisit } from '#lib/library/last-visit.svelte.ts';
	import LibraryPage from '#lib/library/LibraryPage.svelte';
	import { libraryRows } from '#lib/library/library-rows.svelte.ts';
	import RefusedNotice from '#lib/notices/RefusedNotice.svelte';
	import { homeView } from '#lib/page/home-view.ts';
	import { openBuilds } from '#lib/page/open-builds.svelte.ts';
	import { opening } from '#lib/page/opening.svelte.ts';

	/** Loaded at once, so that the first files dropped don't wait for it. */
	const core = loadCore();

	let buildsBand: OpenBuildsBand | undefined = $state();

	let libraryPage: LibraryPage | undefined = $state();

	let firstVisitPage: FirstVisitPage | undefined = $state();

	/** Gives the keyboard to the drop zone of the first visit, once it is drawn in place of the library. */
	async function focusFirstVisit(): Promise<void> {
		await tick();
		firstVisitPage?.focusZone();
	}

	const view = $derived(
		homeView({
			hasShownBuild: openBuilds.current !== undefined,
			isReopening: lastVisit.isReopening,
			libraryHoldsBuilds: libraryRows.holdsBuilds
		})
	);

	// The builds of the library read again once the page first shows it, or must know whether it
	// holds any, and not before: a visit that only looks at its builds never pays for it.
	$effect(() => {
		if (view === 'library' || view === 'reading-library') {
			void libraryRows.readOnce();
		}
	});

	/**
	 * Closes the notice of the files refused, the keyboard on the tab of the build shown, or on the
	 * strip of the library when none is.
	 */
	function closeRefusedNotice(): void {
		opening.dismissRefused();
		if (openBuilds.all.length > 0) {
			void buildsBand?.focusShownTab();
		} else {
			libraryPage?.focusStrip();
		}
	}
</script>

<svelte:head>
	<title>{t('app-page-title')}</title>
</svelte:head>

{#if view === 'build' || view === 'library'}
	<div class="with-bands">
		<SiteBand />
		<!-- Drawn again for each drop that refuses files, so that a screen reader says it again; under the
		     band of the site, so that a tab always touches the page it shows. -->
		{#if opening.refused.length > 0}
			{#key opening.refused}
				<RefusedNotice refused={opening.refused} onclose={closeRefusedNotice} />
			{/key}
		{/if}
		<!-- While a build is open only: the library of a visit with none has the band of the site alone. -->
		{#if openBuilds.all.length > 0}
			<OpenBuildsBand bind:this={buildsBand} focusPage={() => libraryPage?.focusStrip()} />
		{/if}
		{#if view === 'library'}
			<LibraryPage bind:this={libraryPage} focusFirstVisit={() => void focusFirstVisit()} />
		{:else if openBuilds.current !== undefined}
			<BuildPage build={openBuilds.current} />
		{/if}
		<StatusBar />
	</div>
{:else if view === 'first-visit'}
	<FirstVisitPage bind:this={firstVisitPage} {core} />
{/if}

<style>
	/* The whole height of the window, the page between the bands and the status bar taking what they
	   leave; in a layer of its own. */
	.with-bands {
		isolation: isolate;
		display: flex;
		flex-direction: column;
		min-height: 100vh;
	}
</style>
