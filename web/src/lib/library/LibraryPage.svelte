<!-- The library (specs.md, Window layout; 2l2 of the mock-up), the home page once a build was
     opened, under the bands of the page: a calm page on the graph paper of the blocks, without the
     fluid and the watermark of the first visit, its content 880 pixels wide at most: its title and
     the number of its builds once it is read, the strip to drop the files on, a row per build, the
     last opened first, one at a time asking whether to remove its build, the line that says where
     the builds stay; then the foot of the site, which the paper of the page runs on over. -->
<script lang="ts">
	import { t } from '#lib/i18n.ts';
	import { openBuilds } from '#lib/page/open-builds.svelte.ts';
	import SiteFoot from '#lib/site/SiteFoot.svelte';
	import DropStrip from './DropStrip.svelte';
	import { libraryRows } from './library-rows.svelte.ts';
	import LibraryRowComponent from './LibraryRow.svelte';
	import { removeFromLibrary } from './remove-from-library.ts';

	interface Props {
		/** Gives the keyboard to the first visit, once the last build is removed. */
		focusFirstVisit: () => void;
	}

	let { focusFirstVisit }: Props = $props();

	let strip: DropStrip;
	/**
	 * The rows drawn, by the key of their build; none once a row is gone. A `$state`, though only
	 * the moves of the keyboard read it: Svelte warns when the page runs of a `bind:this` into a
	 * plain object.
	 */
	const drawnRows: Record<string, LibraryRowComponent | null> = $state({});
	/** The key of the build whose row asks whether to remove it, none when no row asks. */
	let askingKey: string | undefined = $state();
	/** The keys of the builds open in a tab. */
	const openKeys = $derived(new Set(openBuilds.all.map((build) => build.contentKey)));

	/** Gives the keyboard to the strip, the first thing the page offers to do. */
	export function focusStrip(): void {
		strip.focus();
	}

	/** Stops asking, the keyboard back on the bin of the row. */
	function cancel(contentKey: string): void {
		askingKey = undefined;
		void drawnRows[contentKey]?.focusBin();
	}

	/**
	 * Removes a build, the keyboard on the row that takes its place, or on the one before it when it
	 * was the last; on the first visit, which comes back once the library holds none.
	 */
	function remove(contentKey: string): void {
		const rows = libraryRows.rows;
		const index = rows.findIndex((row) => row.contentKey === contentKey);
		const nextKey = (rows[index + 1] ?? rows[index - 1])?.contentKey;
		askingKey = undefined;
		removeFromLibrary(contentKey);
		if (nextKey === undefined) {
			focusFirstVisit();
		} else {
			void drawnRows[nextKey]?.focusOpen();
		}
	}
</script>

<main class="library">
	<div class="content">
		<div class="head">
			<h1>{t('library-title')}</h1>
			{#if libraryRows.count !== undefined}
				<span class="count">{t('library-count', { count: libraryRows.count })}</span>
			{/if}
		</div>
		<DropStrip bind:this={strip} />
		{#if libraryRows.rows.length > 0}
			<ol class="rows">
				{#each libraryRows.rows as row (row.contentKey)}
					<LibraryRowComponent
						bind:this={drawnRows[row.contentKey]}
						{row}
						isOpen={openKeys.has(row.contentKey)}
						isAsking={askingKey === row.contentKey}
						onask={() => (askingKey = row.contentKey)}
						oncancel={() => {
							cancel(row.contentKey);
						}}
						onremove={() => {
							remove(row.contentKey);
						}}
					/>
				{/each}
			</ol>
		{/if}
		<p class="kept-here">{t('library-kept-here')}</p>
	</div>
</main>
<SiteFoot />

<style>
	/* The page takes the height its bands and its foot leave it in the window. */
	.library {
		position: relative;
		isolation: isolate;
		flex: 1;
	}

	/* The graph paper of the blocks (base.css, .graph-paper), running on over the top of the foot,
	   fading out as the page fades into the shade of the foot (the mock-up, js/site-foot.js). */
	.library::before {
		content: '';
		position: absolute;
		inset: 0 0 auto;
		z-index: -1;
		height: calc(100% + var(--site-foot-fade));
		pointer-events: none;
		background: var(--texture-colour);
		opacity: var(--texture-opacity);
		mask-image:
			var(--texture), linear-gradient(#000 calc(100% - var(--site-foot-fade)), transparent);
		mask-size:
			var(--texture-size) var(--texture-size),
			100% 100%;
		mask-repeat: repeat, no-repeat;
		mask-position:
			calc(var(--texture-size) / 8) calc(var(--texture-size) / 8),
			0 0;
		mask-composite: intersect;
	}

	.content {
		display: flex;
		flex-direction: column;
		gap: 18px;
		max-width: 880px;
		margin: 0 auto;
		padding: 28px 40px 24px;
	}

	.head {
		display: flex;
		align-items: baseline;
		gap: 14px;
	}

	/* In the font of the title of the first visit, smaller. */
	h1 {
		margin: 0;
		font-family: var(--brand-font);
		font-weight: 800;
		font-size: var(--size-page-title);
		line-height: 1;
		letter-spacing: -0.05em;
	}

	.count {
		color: var(--weak);
		font-size: var(--size-body);
	}

	/* The rows touching, told apart by their shade (LibraryRow.svelte). */
	.rows {
		display: flex;
		flex-direction: column;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.kept-here {
		margin: 6px 0 0;
		color: var(--weak);
		font-size: var(--size-note-up);
		text-align: center;
	}
</style>
