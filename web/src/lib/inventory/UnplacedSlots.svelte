<!-- The slots the drawing has no place for, in a short list under it (specs.md, Window layout: the
     drawing; js/side-inventory.js of the mock-up, inventoryOthers): an id the game doesn't have, a
     charm of `Trinket1` the game data don't know; a line each, its thumbnail, its slot, the name of
     its item, « Unknown » in the yellow of the sticky note « ? » after a unique the game data
     don't know; a line opens the card of its hint on hover where its parent gives one; in the
     Inventory tab, a line is a button that shows its hint in the box, its thumbnail then edged as a
     slot of the drawing, flashing once when it is chosen (the owner, 2026-12-05). Nothing when the
     drawing has a place for every cell. -->
<script lang="ts">
	import type { ShownCell } from '#lib/core.ts';
	import { t } from '#lib/i18n.ts';
	import { pageGameData } from '#lib/page/game-data.svelte.ts';
	import { cellKey, type WeaponSet } from './inventory-cells.ts';
	import { isDrawn } from './inventory-layout.ts';
	import ItemInSlot from './ItemInSlot.svelte';
	import { isShownCell, type SlotChoice, settlesAfterItsFlash } from './slot-choice.ts';
	import { slotContent } from './slot-content.ts';
	import type { SlotHover } from './slot-on-hover.ts';
	import { hintedItemName } from './slot-words.ts';

	interface Props {
		/** The cells with a hint at the level, shown with the weapon set. */
		cells: readonly ShownCell[];
		weaponSet: WeaponSet;
		/** What a line does on hover; none where its card isn't shown. */
		hoverOf?: ((hintedCell: ShownCell) => SlotHover) | undefined;
		/** What a click on a line does, where it chooses its hint (the Inventory tab). */
		choice?: SlotChoice | undefined;
	}

	let { cells, weaponSet, hoverOf, choice }: Props = $props();

	const unplaced = $derived(cells.filter(({ cell }) => !isDrawn(cell, weaponSet)));
</script>

{#if unplaced.length > 0}
	<ul class="unplaced">
		{#each unplaced as hintedCell (cellKey(hintedCell.cell))}
			{@const { cell, shown } = hintedCell}
			{@const content = slotContent(shown.onSlot.item, pageGameData.state)}
			{@const isShown = isShownCell(choice, cell)}
			{#snippet lineContent()}
				<span
					class={[
						'thumbnail',
						'slot-box',
						isShown && 'is-shown',
						isShown && choice?.isJustChosen && 'is-flashing'
					]}
					{@attach choice && settlesAfterItsFlash(choice)}
				>
					<ItemInSlot {content} room="mark" explainsTheNote={hoverOf === undefined} />
				</span>
				<span class="slot">{t('slot-name', { slot: cell.slot })}</span>
				<span class="name">{hintedItemName(shown.onSlot.item)}</span>
				{#if content?.kind === 'unknown'}<span class="unknown-word">
						{t('inventory-unknown')}
					</span>{/if}
			{/snippet}
			<li {...hoverOf?.(hintedCell)}>
				{#if choice}
					<button
						type="button"
						class="line"
						aria-pressed={isShown}
						onclick={() => choice.choose(cell)}
					>
						{@render lineContent()}
					</button>
				{:else}
					<span class="line">{@render lineContent()}</span>
				{/if}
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

	/* Chosen by a click, in the Inventory tab. */
	button.line {
		width: 100%;
		margin: 0;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}

	/* Under the pointer, the edge of its thumbnail a little lighter, to say a click chooses it. */
	button.line:hover .thumbnail:not(.is-shown) {
		box-shadow: var(--slot-line-hover);
	}

	.thumbnail {
		flex: none;
		width: 20px;
		height: 20px;
		padding: 1px;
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
