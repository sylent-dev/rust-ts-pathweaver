<!-- The card of a hinted slot on hover (specs.md, Window layout: the card of a hinted slot;
     slotHoverHtml of js/slot-hover.js of the mock-up, 2j3, 2k, 6f), in the construction of every
     card (HoverCard.svelte), without art (the owner, 2026-11-21: a staff doesn't fit a square):
     - its title, the name of the item, a unique in gold as its hint says it, even one the game
       data don't know, as the box of the Inventory tab writes it; its subtitle, its kind (« Staff »), for a
       unique its kind and its base (« Unique gloves · Fine Bracers »), its slot when the game data
       don't know the item;
     - in its body, the implicits of a unique above a line, its other stats, then the options of a
       unique of choices under a line, « 4 of these 14 » and a chip per option, its lines whole in
       the tooltip of the browser (6f, the owner, 2026-12-04); what the data lack (« Its stats are
       not in the data yet », « Not in the game data of 0.5.5 »); the slot and the levels of the
       hint, the slot left out when the subtitle says it;
     - the note of its author under « From the author », without the numbers at the start of its
       lines and the line that names its item, which the core takes off. -->
<script lang="ts">
	import HoverCard from '#lib/cards/HoverCard.svelte';
	import { levelsWords } from '#lib/cards/levels-words.ts';
	import { t } from '#lib/i18n.ts';
	import { pageGameData } from '#lib/page/game-data.svelte.ts';
	import { isKnownItem, itemKindWords, itemOnCard } from './item-on-card.ts';
	import ItemStats from './ItemStats.svelte';
	import { hintedItemName } from './slot-words.ts';
	import type { SlotOnHover } from './slot-on-hover.ts';

	interface Props {
		card: Omit<SlotOnHover, 'position'>;
	}

	let { card }: Props = $props();
	const { hint, slot, level, over } = $derived(card);

	const namedItem = $derived(itemOnCard(hint.onSlot.item, pageGameData.state));
	const slotName = $derived(t('slot-name', { slot }));
	const title = $derived(hintedItemName(hint.onSlot.item));
	const subtitle = $derived(itemKindWords(namedItem, slotName));
	const slotAndLevels = $derived(
		isKnownItem(namedItem)
			? `${slotName}${t('cards-separator')}${levelsWords(hint.held, level)}`
			: levelsWords(hint.held, level)
	);
</script>

{#snippet body()}
	<ItemStats {namedItem} />
	<p class="slot-and-levels">{slotAndLevels}</p>
{/snippet}

<HoverCard
	{title}
	{subtitle}
	{over}
	{body}
	notes={hint.noteUnderItem === undefined ? [] : [hint.noteUnderItem]}
	--title-colour={hint.onSlot.item.kind === 'unique' ? 'var(--unique)' : 'var(--on-band)'}
/>

<style>
	/* Under the stats, 6 pixels apart; at the top of the body without them. */
	.slot-and-levels {
		margin: 6px 0 0;
		color: var(--on-band-weak);
		font-size: 11px;
	}

	.slot-and-levels:first-child {
		margin-top: 0;
	}
</style>
