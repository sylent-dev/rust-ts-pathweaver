<!-- The drawing of the inventory at a level, for one weapon set (specs.md, Window layout: the
     drawing; js/side-inventory.js of the mock-up, inventoryDrawing): the slots as in the game,
     each a box with square corners, darker than its place with a line of 1 pixel, holding the
     item of its hint (ItemInSlot), its words where the box is two cells wide; an empty slot its
     name in the weak grey where it fits, and in its tooltip; a hinted slot opens the card of its
     hint on hover where its parent gives one. The drawer of the Overview draws it at 32 pixels a
     cell, the Inventory tab at 44. -->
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
		/** The side of a cell of the game, in pixels. */
		cellPixels: number;
		/** What a hinted slot does on hover; none where its card isn't shown. */
		hoverOf?: ((hintedCell: ShownCell) => SlotHover) | undefined;
	}

	let { cells, weaponSet, cellPixels, hoverOf }: Props = $props();

	/** A length of the layout in pixels, rounded so that the edges fall on whole pixels. */
	const pixels = (units: number): string =>
		`${Math.round((units * cellPixels) / UNITS_PER_CELL)}px`;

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

	/* B4 at 25 % (the owner, 2026-11-20, of seven looks): darker than its place, a line of 1 pixel. */
	.slot {
		position: absolute;
		display: grid;
		place-items: center;
		box-sizing: border-box;
		padding: 2px;
		overflow: hidden;
		background: var(--slot-box);
		box-shadow: inset 0 0 0 1px var(--slot-line);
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
