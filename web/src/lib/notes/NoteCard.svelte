<!-- The card of a note of the author on hover of its mark (specs.md, The author's texts and
     Window layout; noteHoverHtml of js/note-hover.js of the mock-up, 2j5, 2k), in the construction
     of every card (HoverCard.svelte), without art nor body: its head names what carries the note,
     its place first in the weak grey (« Spark · Efficiency II »), then the notes with their markup,
     under « From the author » as in every card, « and N more notes » past the first hundred. -->
<script lang="ts">
	import HoverCard from '#lib/cards/HoverCard.svelte';
	import type { NoteOnHover } from './note-on-hover.ts';

	interface Props {
		card: Pick<NoteOnHover, 'carrierName' | 'place' | 'notes' | 'moreNotes' | 'over'>;
	}

	let { card }: Props = $props();
</script>

<HoverCard
	title={card.carrierName}
	place={card.place}
	over={card.over}
	notes={card.notes}
	moreNotes={card.moreNotes}
/>
