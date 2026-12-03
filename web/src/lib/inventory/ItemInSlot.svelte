<!-- What a hinted slot holds, in its box (specs.md, Window layout: the drawing; js/side-inventory.js
     of the mock-up, slotInner and thumbInner): the image of the item, at its own proportions inside
     the box; the words of a free text of its author, or the grey sticky note where they don't fit;
     the name of a unique the game data don't know with the yellow sticky note « ? » at its corner,
     or the note alone where the name doesn't fit. Nothing while the game data load. It fills the
     box of its slot, which sets its size and its edge. -->
<script lang="ts">
	import { t } from '#lib/i18n.ts';
	import { loadedGameData, pageGameData } from '#lib/page/game-data.svelte.ts';
	import WarningMark from '#lib/warnings/WarningMark.svelte';
	import FreeTextNote from './FreeTextNote.svelte';
	import type { SlotContent } from './slot-content.ts';

	interface Props {
		/** What the slot holds, none while the game data load. */
		content: SlotContent | undefined;
		/** Whether its box has room for words, or for a mark alone (a small slot, a thumbnail). */
		room: 'words' | 'mark';
	}

	let { content, room }: Props = $props();

	const notInGameData = $derived(
		t('warnings-not-in-game-data', { version: loadedGameData(pageGameData.state)?.version ?? '' })
	);
</script>

{#if content !== undefined}
	<span class="item">
		{#if content.kind === 'image'}
			<img class="image" src={content.address} alt={content.name} />
		{:else if content.kind === 'unknown'}
			{#if room === 'words'}<span class="words">{content.name}</span>{/if}
			<span class={['unknown', room === 'words' && 'is-at-corner']}>
				<WarningMark explanation={notInGameData} />
			</span>
		{:else if room === 'words' && content.words !== undefined}
			<span class="words">{content.words}</span>
		{:else}
			<FreeTextNote />
		{/if}
	</span>
{/if}

<style>
	.item {
		position: relative;
		display: grid;
		place-items: center;
		width: 100%;
		height: 100%;
		min-height: 0;
	}

	/* The image fills its box at its own proportions. */
	.image {
		display: block;
		width: 100%;
		height: 100%;
		min-height: 0;
		object-fit: contain;
	}

	.words {
		padding: 2px 3px;
		font-size: 10px;
		line-height: 1.2;
		text-align: center;
		overflow-wrap: anywhere;
	}

	.unknown {
		display: grid;
	}

	/* Pinned at the corner of a box that writes its name, over its edge. */
	.unknown.is-at-corner {
		position: absolute;
		top: -5px;
		right: -4px;
	}
</style>
