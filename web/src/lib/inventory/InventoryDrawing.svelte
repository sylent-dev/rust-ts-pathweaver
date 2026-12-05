<!-- The drawing of the inventory at a level, for one weapon set (specs.md, Window layout: the
     drawing; js/side-inventory.js of the mock-up, inventoryDrawing): the slots as in the game,
     each a box with square corners, darker than its place with a line of 1 pixel, holding the
     item of its hint (ItemInSlot), its words where the box is two cells wide; an empty slot its
     name in the weak grey where it fits, and in its tooltip; a hinted slot opens the card of its
     hint on hover where its parent gives one.

     Its custom property, which its place sets:
     - --cell-pixels: the side of a cell of the game, 32px (the drawer of the Overview); the
       Inventory tab sets 44px, 56px in a wide window, which a container query of its place
       chooses. -->
<script lang="ts">
	import type { ShownCell } from '#lib/core.ts';
	import { t } from '#lib/i18n.ts';
	import { pageGameData } from '#lib/page/game-data.svelte.ts';
	import {
		cellKey,
		DRAWING_SIDE_UNITS,
		hasRoomForWords,
		isSameCell,
		slotBoxes,
		UNITS_PER_CELL,
		type WeaponSet
	} from './inventory-layout.ts';
	import ItemInSlot from './ItemInSlot.svelte';
	import { slotContent } from './slot-content.ts';
	import type { SlotHover } from './slot-on-hover.ts';

	interface Props {
		/** The cells with a hint at the level. */
		cells: readonly ShownCell[];
		weaponSet: WeaponSet;
		/** What a hinted slot does on hover; none where its card isn't shown. */
		hoverOf?: ((hintedCell: ShownCell) => SlotHover) | undefined;
	}

	let { cells, weaponSet, hoverOf }: Props = $props();

	/**
	 * A length of the layout at the side of a cell its place sets, rounded so that the edges fall on
	 * whole pixels.
	 */
	const pixels = (units: number): string =>
		`round(calc(${units} * var(--cell-pixels, 32px) / ${UNITS_PER_CELL}), 1px)`;

	const slots = $derived(
		slotBoxes(weaponSet).map((box) => ({
			box,
			hintedCell: cells.find(({ cell }) => isSameCell(cell, box.cell))
		}))
	);
</script>

<div
	class="drawing"
	style:width={pixels(DRAWING_SIDE_UNITS)}
	style:height={pixels(DRAWING_SIDE_UNITS)}
>
	{#each slots as { box, hintedCell } (cellKey(box.cell))}
		{@const room = hasRoomForWords(box) ? 'words' : 'mark'}
		{@const content = hintedCell && slotContent(hintedCell.shown.onSlot.item, pageGameData.state)}
		{@const slotName = t('slot-name', { slot: box.cell.slot })}
		<div
			class={[
				'slot',
				'slot-box',
				hintedCell === undefined ? 'is-empty' : 'is-hinted',
				content?.kind === 'unknown' && 'is-unknown'
			]}
			style:left={pixels(box.leftUnits)}
			style:top={pixels(box.topUnits)}
			style:width={pixels(box.widthUnits)}
			style:height={pixels(box.heightUnits)}
			data-slot={box.cell.slot}
			title={hintedCell === undefined ? t('inventory-empty-slot', { slotName }) : undefined}
			{...hintedCell && hoverOf?.(hintedCell)}
		>
			{#if hintedCell !== undefined}
				<ItemInSlot {content} {room} />
			{:else if room === 'words'}
				<span class="empty-name">{slotName}</span>
			{/if}
		</div>
	{/each}
</div>

<style>
	.drawing {
		position: relative;
	}

	.slot {
		position: absolute;
		display: grid;
		place-items: center;
		padding: 2px;
		overflow: hidden;
	}

	/* Its card on hover is the only thing to do on it. */
	.slot.is-hinted {
		cursor: default;
	}

	/* The sticky note « ? » pinned over the corner of the box. */
	.slot.is-unknown {
		overflow: visible;
	}

	.empty-name {
		color: var(--weak);
		font-size: 10px;
		opacity: 0.7;
	}
</style>
