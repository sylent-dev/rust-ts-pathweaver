<!-- The sign of a line of what changes at a level (specs.md, Window layout): + what comes, ⇄ what
     replaces another, − what goes, in semi-bold in the colour of the change (C1, the owner,
     2026-11-19), the mark of a note for a note set again, which opens the card of its notes on
     hover when they are there (NoteMark.svelte); the window of « N changes » and « New at N »
     alike.

     Its custom property: --change-weak, the grey of the mark of a note, var(--weak). -->
<script lang="ts">
	import Icon from '#lib/icons/Icon.svelte';
	import NoteMark from '#lib/notes/NoteMark.svelte';
	import type { ChangeLine, ChangeSign } from './change-lines.ts';

	interface Props {
		line: Pick<ChangeLine, 'sign' | 'authorNotes'>;
		/** Opens the card of the notes of the line, from the mark of a note set again. */
		onnoteenter: (event: PointerEvent) => void;
		/** Closes it once the pointer had its moment to reach it. */
		onnoteleave: () => void;
	}

	let { line, onnoteenter, onnoteleave }: Props = $props();

	/** The sign of a change but a note set again, whose sign is the mark of a note. */
	const SIGNS = { added: '+', replaced: '⇄', gone: '−' } satisfies Record<
		Exclude<ChangeSign, 'note'>,
		string
	>;
</script>

<span class={['sign', `is-${line.sign}`]}>
	{#if line.sign !== 'note'}
		{SIGNS[line.sign]}
	{:else if line.authorNotes !== undefined}
		<NoteMark onpointerenter={onnoteenter} onpointerleave={onnoteleave} />
	{:else}
		<Icon name="note" size={12} />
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

	/* The mark of a note, 2 pixels under the baseline; with its card, in the grey of the sign. */
	.sign :global(svg) {
		vertical-align: -2px;
	}

	.is-note {
		--note-mark-gap: 0;
		--note-mark-colour: currentColor;
	}
</style>
