<!-- The card of a passive on hover (specs.md, Passive tree; hoverHtml of js/tree-hover.js of the
     mock-up, 2i3, 2k), in the construction of every card (HoverCard.svelte), without art (the
     owner, 2026-11-21: its icon is right beside the card, on the tree), see-through over the
     tree: its name; its kind as its subtitle (« Notable », « Ascendancy · Notable »); in its
     body its stats, then in the weak grey its state at the level and its weapon set (« Taken at
     level 16 · set I »); the notes of the author on the entries that take it there. -->
<script lang="ts">
	import HoverCard from '#lib/cards/HoverCard.svelte';
	import { loadedGameData, pageGameData } from '#lib/page/game-data.svelte.ts';
	import { passiveCardWords, type PassiveCardContent } from './passive-on-hover.ts';

	interface Props {
		card: PassiveCardContent;
	}

	let { card }: Props = $props();

	const text = $derived(loadedGameData(pageGameData.state)?.passiveText(card.passive.textsId));
	const words = $derived(passiveCardWords(card, text));
</script>

{#snippet body()}
	{#if words.stats.length > 0}
		<ul class="stats">
			{#each words.stats as stat, index (index)}
				<li>{stat}</li>
			{/each}
		</ul>
	{/if}
	<p class="state">{words.state}</p>
{/snippet}

<HoverCard
	title={words.title}
	subtitle={words.subtitle}
	over="tree"
	{body}
	notes={words.notes}
	moreNotes={words.moreNotes}
/>

<style>
	/* As the stats of an item (ItemStats.svelte); a stat of two lines keeps its line break. */
	.stats {
		margin: 0;
		padding: 0;
		list-style: none;
		white-space: pre-line;
	}

	.stats li + li {
		margin-top: 3px;
	}

	/* Under the stats, 6 pixels apart, as the levels of a slot; at the top of the body without
	   them. */
	.state {
		margin: 6px 0 0;
		color: var(--on-band-weak);
		font-size: 11px;
	}

	.state:first-child {
		margin-top: 0;
	}
</style>
