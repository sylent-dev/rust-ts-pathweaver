<!-- What the drop zone of the first visit says when no file of a drop opens (specs.md, Window
     layout): what went wrong, then the file and its reason in the red, or a line each of several
     files, four at most, from five the first three and « and N more »; its title as that of the
     zone, read from the box of the zone (ZoneBox) without a default (--zone-title-size,
     --zone-title-weight, --zone-title-spacing). -->
<script lang="ts">
	import { t } from '#lib/i18n.ts';
	import type { RefusedRead } from '#lib/page/opening.svelte.ts';
	import { listedRefusals, refusalReason, refusalTitle } from '#lib/page/refusal-text.ts';

	interface Props {
		/** The files of the drop, all refused: one or more. */
		refused: readonly RefusedRead[];
	}

	let { refused }: Props = $props();

	const refusals = $derived(listedRefusals(refused));

	const title = $derived(refusalTitle(refused));
</script>

<div class="refusal" class:is-list={refused.length > 1}>
	<strong>{title}</strong>
	{#if refused.length > 1}
		<ul>
			{#each refusals.listed as file, index (index)}
				<!-- Cut by « … » at the width of the zone. -->
				<li>
					<span class="file">{file.fileName}</span>
					<span class="reason">{refusalReason(file.refusal)}</span>
				</li>
			{/each}
			{#if refusals.more > 0}
				<li class="more">{t('refused-more', { count: refusals.more })}</li>
			{/if}
		</ul>
	{:else if refused[0]}
		<p>
			<span class="file">{refused[0].fileName}</span>
			<span class="reason">{refusalReason(refused[0].refusal)}</span>
		</p>
	{/if}
</div>

<style>
	/* The message alone at the centre of the zone, the title in the text, the reason in the red. */
	.refusal {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		max-width: 100%;
		text-align: center;
	}

	strong {
		font-size: var(--zone-title-size);
		font-weight: var(--zone-title-weight);
		letter-spacing: var(--zone-title-spacing);
	}

	p {
		margin: 0;
		font-size: var(--size-text-up);
	}

	.file {
		color: var(--text);
	}

	.reason {
		color: var(--error);
	}

	/* Several files: the title, then a line each. The list a block at the centre of the zone, as
	   wide as its longest line, its lines left aligned in it: on the axis of the title, each name
	   starting at the same edge (the owner, 2026-11-28). */
	.is-list {
		width: 100%;
		align-items: stretch;
		gap: 12px;
		text-align: left;
	}

	.is-list strong {
		text-align: center;
	}

	ul {
		display: flex;
		align-self: center;
		max-width: 100%;
		flex-direction: column;
		gap: 6px;
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: var(--size-body-up);
	}

	/* One line each, so that four always fit. */
	li {
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.more {
		color: var(--weak);
	}
</style>
