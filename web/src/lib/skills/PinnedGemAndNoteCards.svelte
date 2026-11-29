<!-- The cards on hover of the gems of a list of skills and of the notes of their authors, fixed
     on the page (gem-and-note-cards.svelte.ts): the card of a gem (GemCard.svelte) at the level it
     was opened at, so that it says the same while it fades out, or the card of a note
     (NoteCard.svelte). -->
<script lang="ts">
	import PinnedCard from '#lib/cards/PinnedCard.svelte';
	import NoteCard from '#lib/notes/NoteCard.svelte';
	import GemCard from './GemCard.svelte';
	import type { GemAndNoteCards } from './gem-and-note-cards.svelte.ts';

	interface Props {
		cards: GemAndNoteCards;
	}

	let { cards }: Props = $props();
</script>

<PinnedCard card={cards.card}>
	{#snippet children(content)}
		{#if content.kind === 'gem'}
			<GemCard
				gem={content.gem}
				listedAs={content.listedAs}
				level={content.level}
				over={content.over}
			/>
		{:else}
			<NoteCard card={content} />
		{/if}
	{/snippet}
</PinnedCard>
