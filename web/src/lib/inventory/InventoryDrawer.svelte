<!-- The inventory of the right column of the Overview, a drawer at its bottom (specs.md, Window
     layout: Inventory; js/side-overflow.js and css/side-inventory.css of the mock-up, 2j4): its
     bar, always there and never moving, on the page and its graph paper with its light from the
     bottom right: « Inventory », the switch of the weapon set, then a thumbnail of 32 pixels per
     hinted slot of the set, eight a row from the edge of the drawing to the right edge of the
     switch, the rows as far apart as the thumbnails. The drawing unrolls upward from the bar over
     the skills, on the same sheet, once the pointer has stayed 200 milliseconds on the bar: it
     rises from behind the bar with the edge, like a roller blind, in 180 milliseconds, and rolls
     back at once when the pointer leaves; unrolled at once too when the system asks for less motion
     (Blind of seven, the owner, 2026-11-20); on a touch screen, a tap in the drawer unrolls it at
     once, a tap elsewhere rolls it back (2m). The sheet is as tall as the drawing and the bar, cut
     to the bar while closed, so that nothing of the bar moves; only the bar takes room in the
     column. Under the drawing, the slots it has no place for. A hinted slot, of the drawing, of the
     thumbnails or of the list, opens the card of its hint on hover (SlotCard.svelte), left of the
     column; after a tap, until the drawer rolls back. A file whose hints name no gear: the bar
     without the switch, saying so, and nothing unrolls. -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { CardOnHover } from '#lib/cards/card-on-hover.svelte.ts';
	import PinnedCard from '#lib/cards/PinnedCard.svelte';
	import type { CharmsOfTheGame, ReadBuild, ShownCell } from '#lib/core.ts';
	import { t } from '#lib/i18n.ts';
	import { tabName } from '#lib/page/build-tab.svelte.ts';
	import { loadedGameData, pageGameData } from '#lib/page/game-data.svelte.ts';
	import { popup, popupArea } from '#lib/page/popup.svelte.ts';
	import { shownWeaponSet } from '#lib/page/weapon-set.svelte.ts';
	import { cellKey, isShownWithWeaponSet } from './inventory-layout.ts';
	import InventoryDrawing from './InventoryDrawing.svelte';
	import ItemInSlot from './ItemInSlot.svelte';
	import SlotCard from './SlotCard.svelte';
	import { slotContent } from './slot-content.ts';
	import { type SlotOnHover, slotHover } from './slot-on-hover.ts';
	import UnplacedSlots from './UnplacedSlots.svelte';
	import WeaponSetSwitch from './WeaponSetSwitch.svelte';

	interface Props {
		build: Pick<ReadBuild, 'kept' | 'totals'>;
		/** The level shown. */
		level: number;
		/** The right column, whose left edge the card of a slot lies beside. */
		column: HTMLElement | undefined;
	}

	let { build, level, column }: Props = $props();

	pageGameData.startLoad();

	/**
	 * No charm known while the game data load or when they couldn't: the charms Maxroll writes in
	 * `Trinket1` stay there, among the slots the drawing has no place for.
	 */
	const NO_CHARMS: CharmsOfTheGame = { bases: [], uniques: [] };
	/**
	 * The side of a cell of the drawing, and of a thumbnail, in pixels: the drawing fills the 288
	 * pixels inside the column (the owner, 2026-11-20).
	 */
	const CELL_PIXELS = 32;

	const namesGear = $derived(build.totals.hints > 0);
	const charms = $derived(loadedGameData(pageGameData.state)?.charms ?? NO_CHARMS);
	/** Asked of the core at each level, not at each change of the weapon set. */
	const inventory = $derived(build.kept.inventoryAt(level, charms));
	const cellsOfTheSet = $derived(
		inventory.cells.filter(({ cell }) => isShownWithWeaponSet(cell.slot, shownWeaponSet.current))
	);
	const slotCard = new CardOnHover<SlotOnHover>();
	// What carried it may now be another hint, or gone: the level moved, the set changed.
	slotCard.closeWhenChanged(() => cellsOfTheSet);
	/** Whether a tap unrolled the drawer, as last seen; another window opened or closed isn't. */
	let wasUnrolledByTap = false;
	// After a tap, it stays until the drawer rolls back: a tap elsewhere, or Esc.
	$effect(() => {
		const isUnrolledByTap = popup.isOpen('inventory-drawer');
		if (wasUnrolledByTap && !isUnrolledByTap) untrack(() => slotCard.close());
		wasUnrolledByTap = isUnrolledByTap;
	});
	/** What a hinted cell does on hover, wherever the drawer shows it. */
	const hoverOf = (hintedCell: ShownCell) =>
		slotHover(
			slotCard,
			{ hint: hintedCell.shown, slot: hintedCell.cell.slot, level },
			() => column
		);

	/** The height of the bar, which the sheet is cut to while closed; none until measured. */
	let barHeightPixels = $state(0);
	/**
	 * A tap on a touch screen, which has no pointer to stay on the bar, unrolls the drawing at once
	 * (2m, the owner, 2026-11-21), as a window open over the page: a click or a tap elsewhere, or
	 * Esc, rolls it back (page-events.ts). A file that names no gear has nothing to unroll.
	 */
	function hearTap(event: PointerEvent): void {
		if (event.pointerType === 'touch' && namesGear) {
			popup.open('inventory-drawer');
		}
	}
</script>

<div
	class={['drawer', namesGear && 'can-unroll', popup.isOpen('inventory-drawer') && 'is-tapped']}
	{...popupArea('inventory-drawer')}
	onpointerdown={hearTap}
>
	<div class="sheet graph-paper" style:--bar-height="{barHeightPixels}px">
		{#if namesGear}
			<div class="blind">
				<div class="unrolled">
					<InventoryDrawing
						cells={cellsOfTheSet}
						weaponSet={shownWeaponSet.current}
						cellPixels={CELL_PIXELS}
						{hoverOf}
					/>
					<UnplacedSlots cells={cellsOfTheSet} weaponSet={shownWeaponSet.current} {hoverOf} />
				</div>
			</div>
		{/if}
	</div>
	<div class="bar" bind:offsetHeight={barHeightPixels}>
		<div class="head">
			<h2 class="title title-font">{tabName('inventory')}</h2>
			{#if namesGear}<WeaponSetSwitch />{/if}
		</div>
		{#if namesGear}
			<div class="thumbnails">
				{#each cellsOfTheSet as hintedCell (cellKey(hintedCell.cell))}
					<span class="thumbnail" {...hoverOf(hintedCell)}>
						<ItemInSlot
							content={slotContent(hintedCell.shown.onSlot.item, pageGameData.state)}
							room="mark"
						/>
					</span>
				{/each}
			</div>
		{:else}
			<p class="no-gear">{t('inventory-no-gear')}</p>
		{/if}
	</div>
</div>
<PinnedCard card={slotCard}>
	{#snippet children(slotOnHover)}
		<SlotCard card={slotOnHover} />
	{/snippet}
</PinnedCard>

<style>
	.drawer {
		position: relative;
	}

	/* The page and its graph paper, its light from the bottom right, under the drawing and the bar
	   alike, cut to the bar while closed. */
	.sheet {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		padding: 0 12px var(--bar-height) 14px;
		background: var(--drawer-image), var(--page);
		clip-path: inset(calc(100% - var(--bar-height)) 0 0 0);
	}

	/* Unrolled after 200 milliseconds in 180, rolled back at once: the transition of the hover
	   alone, so that the cut follows the bar when it is measured, never moving. */
	.can-unroll:hover .sheet {
		clip-path: inset(0);
		transition: clip-path 180ms ease-out 200ms;
	}

	/* Unrolled by a tap at once, without waiting for the pointer to stay. */
	.can-unroll.is-tapped .sheet {
		clip-path: inset(0);
		transition: clip-path 180ms ease-out;
	}

	/* The drawing rises from behind the bar with the edge, without going past its place. */
	.blind {
		overflow: hidden;
	}

	.unrolled {
		padding-top: 14px;
		padding-left: 5px;
		transform: translateY(100%);
	}

	.can-unroll:hover .unrolled {
		transform: none;
		transition: transform 180ms ease-out 200ms;
	}

	.can-unroll.is-tapped .unrolled {
		transform: none;
		transition: transform 180ms ease-out;
	}

	@media (prefers-reduced-motion: reduce) {
		.can-unroll:is(:hover, .is-tapped) :is(.sheet, .unrolled) {
			transition-duration: 0s;
		}
	}

	/* Over the sheet. */
	.bar {
		--sets-inset: 6px;
		position: relative;
		padding: 10px 12px 12px 14px;
		/* The thumbnails read its width. */
		container-type: inline-size;
	}

	.head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
	}

	.title {
		margin: 0 0 8px 4px;
		font-size: 15px;
	}

	/* Eight a row from the edge of the drawing (5 pixels in) to the right edge of the switch (6
	   pixels in), the last of a row on that edge, the rows as far apart as the thumbnails (the
	   owner, 2026-11-21): the gap read from the width of the drawer, at any width of the column. */
	.thumbnails {
		--row-width: calc(100cqw - 11px);
		display: grid;
		grid-template-columns: repeat(8, 32px);
		justify-content: space-between;
		gap: calc((var(--row-width) - 8 * 32px) / 7);
		width: var(--row-width);
		margin: 6px 0 0 5px;
	}

	.thumbnail {
		cursor: default;
		width: 32px;
		height: 32px;
		box-sizing: border-box;
		padding: 2px;
		background: var(--slot-box);
		box-shadow: inset 0 0 0 1px var(--slot-line);
	}

	.no-gear {
		margin: 6px 0 0;
		color: var(--weak);
		font-size: 12px;
	}
</style>
