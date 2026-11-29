<!-- The sign of a line of what changes at a level (specs.md, Window layout): + what comes, ⇄ what
     replaces another, − what goes, in semi-bold in the colour of the change (C1, the owner,
     2026-11-19), the mark of a note for a note set again; the window of « N changes » and « New at
     N » alike.

     Its custom property: --change-weak, the grey of the mark of a note, var(--weak). -->
<script lang="ts">
	import Icon from '#lib/icons/Icon.svelte';
	import type { ChangeSign } from './change-lines.ts';

	interface Props {
		sign: ChangeSign;
	}

	let { sign }: Props = $props();

	/** The sign of a change but a note set again, whose sign is the mark of a note. */
	const SIGNS = { added: '+', replaced: '⇄', gone: '−' } satisfies Record<
		Exclude<ChangeSign, 'note'>,
		string
	>;
</script>

<span class={['sign', `is-${sign}`]}>
	{#if sign === 'note'}
		<Icon name="note" size={12} />
	{:else}
		{SIGNS[sign]}
	{/if}
</span>

<style>
	.sign {
		flex: none;
		width: 12px;
		text-align: center;
		font-weight: 600;
		color: var(--change-weak, var(--weak));
	}

	.is-added {
		color: var(--change-added);
	}

	.is-replaced {
		color: var(--change-swapped);
	}

	.is-gone {
		color: var(--change-gone);
	}

	/* The mark of a note, 2 pixels under the baseline. */
	.sign :global(svg) {
		vertical-align: -2px;
	}
</style>
