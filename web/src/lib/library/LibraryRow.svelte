<!-- A row of the library (specs.md, Window layout; 2l2 of the mock-up), 56 pixels high, a shade
     lighter one row in two, lighter still on hover: a button the width of the row, which opens the
     build, or shows its tab when it is open; the portrait square the full height of the row, in
     colour; the name, cut to fit, in full in its title, over « by author · ascendancy (class) ·
     levels 1–100 »; when it was opened last. Its bin comes at 8d, in the room kept on its right. -->
<script lang="ts">
	import { BYLINE_SEPARATOR } from '#lib/build/byline.ts';
	import BuildName from '#lib/build/BuildName.svelte';
	import BuildPortrait from '#lib/build/BuildPortrait.svelte';
	import { plainName } from '#lib/build/build-name.ts';
	import { pageAscendancy, SMALL_PORTRAIT_SIDE } from '#lib/build/named-ascendancy.ts';
	import { t, tAround } from '#lib/i18n.ts';
	import type { LibraryRow } from './library-rows.svelte.ts';
	import { openFromLibrary } from './open-from-library.ts';
	import { openedAtWords } from './opened-at-words.ts';

	interface Props {
		row: LibraryRow;
	}

	let { row }: Props = $props();

	/** The side of the portrait, the height of the row (the mock-up, css/library.css). */
	const PORTRAIT_SIDE_PIXELS = 56;

	const by = tAround('build-by', 'author');
	const ascendancy = $derived(pageAscendancy(row.ascendancy, SMALL_PORTRAIT_SIDE));
	const levels = $derived(
		row.levels.isSnapshot
			? t('library-snapshot')
			: t('library-levels', { lowest: row.levels.lowest, highest: row.levels.highest })
	);
</script>

<li class="row">
	<button type="button" class="open" onclick={() => void openFromLibrary(row.contentKey)}>
		<BuildPortrait {ascendancy} sidePixels={PORTRAIT_SIDE_PIXELS} />
		<span class="words">
			<!-- Its title on the name it shows in full, not on the button, whose name a screen reader
			     already reads from its words. -->
			<span class="name" title={plainName(row.name)}><BuildName name={row.name} /></span>
			<span class="meta">
				{#if row.author !== undefined}
					{by.before}<bdi>{row.author}</bdi>{by.after}{BYLINE_SEPARATOR}
				{/if}
				{#if ascendancy?.kind === 'known'}
					{t('library-ascendancy', {
						ascendancy: ascendancy.name,
						characterClass: ascendancy.characterClass
					})}{BYLINE_SEPARATOR}
				{:else if ascendancy?.kind === 'unknown'}
					<bdi>{ascendancy.id}</bdi>{BYLINE_SEPARATOR}
				{/if}
				{levels}
			</span>
		</span>
		<span class="opened-at">{openedAtWords(row.openedAtMs, Date.now())}</span>
	</button>
</li>

<style>
	.row {
		height: 56px;
		background: var(--row);
		transition: background-color 0.2s;
	}

	.row:nth-child(even) {
		background: var(--row-even);
	}

	.row:hover {
		background: var(--row-hover);
	}

	.open {
		display: flex;
		align-items: center;
		gap: 16px;
		width: 100%;
		height: 100%;
		/* The room of the bin of 8d, 16 pixels from the time and 56 wide, kept for the time alone. */
		padding: 0 16px 0 0;
		border: none;
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}

	.words {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 3px;
	}

	.name,
	.meta {
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.name {
		font-size: var(--size-text-up);
		font-weight: 600;
	}

	.meta {
		color: var(--weak);
		font-size: var(--size-note-up);
	}

	.opened-at {
		flex: none;
		width: 124px;
		white-space: nowrap;
		color: var(--weak);
		font-family: var(--font-number);
		font-variant-numeric: tabular-nums;
		font-size: var(--size-note);
		text-align: right;
	}
</style>
