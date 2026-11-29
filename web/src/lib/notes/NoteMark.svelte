<!-- The mark of a note of the author (specs.md, The author's texts; noteMark of js/note-hover.js
     of the mock-up, N2 of twelve marks, the owner, 2026-11-19): a speech bubble of 12 pixels in the
     weak grey, after what carries the note, 2 pixels under the baseline of the words beside it,
     which opens its card on hover (NoteCard.svelte); a little lighter under the pointer, which it
     answers 4 pixels around it.

     Its custom properties: --note-mark-gap, the room before it, 5px; --note-mark-colour, its grey,
     var(--on-band-weak). -->
<script lang="ts">
	import { t } from '#lib/i18n.ts';
	import Icon from '#lib/icons/Icon.svelte';

	interface Props {
		/** Opens the card of the note. */
		onpointerenter: (event: PointerEvent) => void;
		/** Closes it once the pointer had its moment to reach it. */
		onpointerleave: () => void;
	}

	let { onpointerenter, onpointerleave }: Props = $props();
</script>

<span
	class="note-mark"
	role="img"
	aria-label={t('cards-note-mark')}
	{onpointerenter}
	{onpointerleave}
>
	<Icon name="note" size={12} />
</span>

<style>
	.note-mark {
		position: relative;
		display: inline-flex;
		flex: none;
		margin-left: var(--note-mark-gap, 5px);
		vertical-align: -2px;
		color: var(--note-mark-colour, var(--on-band-weak));
		cursor: default;
	}

	.note-mark::after {
		content: '';
		position: absolute;
		inset: -4px;
	}

	.note-mark:hover {
		color: var(--on-band);
	}
</style>
