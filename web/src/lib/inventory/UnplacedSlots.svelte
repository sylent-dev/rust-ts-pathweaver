<!-- The slots the drawing has no place for, in a short list under it (specs.md, Window layout: the
     drawing; js/side-inventory.js of the mock-up, inventoryOthers): an id the game doesn't have, a
     charm of `Trinket1` the game data don't know; a line each, its thumbnail, its slot, the name of
     its item, « Unknown » in the yellow of the sticky note « ? » after a unique the game data
     don't know; a line opens the card of its hint on hover where its parent gives one. Nothing when
     the drawing has a place for every cell. -->
<script lang="ts">
	import type { HintedItem, ShownCell } from '#lib/core.ts';
	import { t } from '#lib/i18n.ts';
	import { pageGameData } from '#lib/page/game-data.svelte.ts';
	import { cellKey, isDrawn, type WeaponSet } from './inventory-layout.ts';
	import ItemInSlot from './ItemInSlot.svelte';
	import { slotContent } from './slot-content.ts';
	import type { SlotHover } from './slot-on-hover.ts';

	interface Props {
		/** The cells with a hint at the level, shown with the weapon set. */
		cells: readonly ShownCell[];
		weaponSet: WeaponSet;
		/** What a line does on hover; none where its card isn't shown. */
		hoverOf?: ((hintedCell: ShownCell) => SlotHover) | undefined;
	}

	let { cells, weaponSet, hoverOf }: Props = $props();

	const unplaced = $derived(cells.filter(({ cell }) => !isDrawn(cell, weaponSet)));

	/** The name of the item a hint names, or that it names none. */
	function itemName(item: HintedItem): string {
		return item.kind === 'unnamed' ? t('inventory-hint-without-text') : item.name;
	}
</script>

{#if unplaced.length > 0}
	<ul class="unplaced">
		{#each unplaced as hintedCell (cellKey(hintedCell.cell))}
			{@const { cell, shown } = hintedCell}
			{@const content = slotContent(shown.onSlot.item, pageGameData.state)}
			<li class="line" {...hoverOf?.(hintedCell)}>
				<span class="thumbnail"><ItemInSlot {content} room="mark" /></span>
				<span class="slot">{t('slot-name', { slot: cell.slot })}</span>
				<span class="name">{itemName(shown.onSlot.item)}</span>
				{#if content?.kind === 'unknown'}<span class="unknown-word">
						{t('inventory-unknown')}
					</span>{/if}
			</li>
		{/each}
	</ul>
{/if}

<style>
	.unplaced {
		margin: 10px 0 0;
		padding: 0;
		list-style: none;
		font-size: 12.5px;
	}

	.line {
		display: flex;
		cursor: default;
		align-items: center;
		gap: 8px;
		min-height: 24px;
	}

	.thumbnail {
		flex: none;
		width: 20px;
		height: 20px;
		box-sizing: border-box;
		padding: 1px;
		background: var(--slot-box);
		box-shadow: inset 0 0 0 1px var(--slot-line);
	}

	.slot {
		flex: none;
		width: 58px;
		color: var(--on-band-weak);
		font-size: 10px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	.name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.unknown-word {
		margin-left: 6px;
		color: var(--unknown-note);
		font-size: 10px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
</style>
