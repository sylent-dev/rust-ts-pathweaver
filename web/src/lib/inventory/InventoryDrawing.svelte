<!-- The drawing of the inventory at a level, for one weapon set (specs.md, Window layout: the
     drawing; js/side-inventory.js of the mock-up, inventoryDrawing): the slots as in the game,
     each a box with square corners, darker than its place with a line of 1 pixel, holding the
     item of its hint (ItemInSlot), its words where the box is two cells wide; an empty slot its
     name in the weak grey where it fits, and in its tooltip; a hinted slot opens the card of its
     hint on hover where its parent gives one, or is chosen by a click where its parent gives a
     choice (the Inventory tab): the slot whose hint the box shows has an edge of 1 pixel in the
     accent, which flashes once when it is chosen, at once when the system asks for less motion
     (S3, the owner, 2026-11-21); under the pointer, a slot's edge a little lighter.

     Its custom property, which its place sets:
     - --cell-pixels: the side of a cell of the game, 32px (the drawer of the Overview); the
       Inventory tab sets 44px, 56px in a wide window, which a container query of its place
       chooses. -->
<script lang="ts" module>
	import type { InventoryCell } from '#lib/core.ts';

	/** What a click on a hinted slot does, where its hint is chosen (the Inventory tab). */
	export interface SlotChoice {
		/** The cell whose hint the box shows; none when it shows a hint upcoming. */
		readonly shownCell: InventoryCell | undefined;
		/** Whether the hint shown was just chosen: the edge of its slot flashes once. */
		readonly isJustChosen: boolean;
		choose(cell: InventoryCell): void;
		/** Once the edge has flashed, or its flash was cut short. */
		settle(): void;
	}
</script>

<script lang="ts">
	import type { Attachment } from 'svelte/attachments';
	import { on } from 'svelte/events';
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
	import { cellInWords, hintedItemName } from './slot-words.ts';
	import type { SlotHover } from './slot-on-hover.ts';

	interface Props {
		/** The cells with a hint at the level. */
		cells: readonly ShownCell[];
		weaponSet: WeaponSet;
		/** What a hinted slot does on hover; none where its card isn't shown. */
		hoverOf?: ((hintedCell: ShownCell) => SlotHover) | undefined;
		/** What a click on a hinted slot does; none where its hint isn't chosen. */
		choice?: SlotChoice | undefined;
	}

	let { cells, weaponSet, hoverOf, choice }: Props = $props();

	/**
	 * Settles the choice once the flash of the slot has ended, or was cut short (the level or the
	 * weapon set changed during it): its own animation, not one of its content, which bubbles up
	 * to it.
	 */
	function settlesAfterItsFlash(slotChoice: SlotChoice): Attachment<HTMLElement> {
		return (slot) => {
			const settleOwn = (event: AnimationEvent): void => {
				if (event.target === slot) {
					slotChoice.settle();
				}
			};
			const stopEnd = on(slot, 'animationend', settleOwn);
			const stopCancel = on(slot, 'animationcancel', settleOwn);
			return () => {
				stopEnd();
				stopCancel();
			};
		};
	}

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
		{@const choiceOfTheSlot = hintedCell && choice}
		{@const isShown = choice?.shownCell !== undefined && isSameCell(choice.shownCell, box.cell)}
		<svelte:element
			this={choiceOfTheSlot ? 'button' : 'div'}
			type={choiceOfTheSlot ? 'button' : undefined}
			class={[
				'slot',
				'slot-box',
				hintedCell === undefined ? 'is-empty' : 'is-hinted',
				content?.kind === 'unknown' && 'is-unknown',
				isShown && 'is-shown',
				isShown && choice?.isJustChosen && 'is-flashing'
			]}
			aria-pressed={choiceOfTheSlot ? isShown : undefined}
			aria-label={choiceOfTheSlot
				? t('inventory-slot-choice', {
						item: hintedItemName(hintedCell.shown.onSlot.item),
						slot: cellInWords(box.cell)
					})
				: undefined}
			onclick={choiceOfTheSlot ? () => choiceOfTheSlot.choose(box.cell) : undefined}
			{@attach choiceOfTheSlot && settlesAfterItsFlash(choiceOfTheSlot)}
			style:left={pixels(box.leftUnits)}
			style:top={pixels(box.topUnits)}
			style:width={pixels(box.widthUnits)}
			style:height={pixels(box.heightUnits)}
			data-slot={box.cell.slot}
			title={hintedCell === undefined ? t('inventory-empty-slot', { slotName }) : undefined}
			{...hintedCell && hoverOf?.(hintedCell)}
		>
			{#if hintedCell !== undefined}
				<ItemInSlot {content} {room} explainsTheNote={hoverOf === undefined} />
			{:else if room === 'words'}
				<span class="empty-name">{slotName}</span>
			{/if}
		</svelte:element>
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

	/* Chosen by a click, in the Inventory tab. */
	button.slot {
		margin: 0;
		border: 0;
		cursor: pointer;
	}

	/* Under the pointer, a slot's edge a little lighter, to say a click chooses it. */
	button.slot:not(.is-shown):hover {
		box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--text) 35%, transparent);
	}

	.slot.is-shown {
		box-shadow: inset 0 0 0 1px var(--accent);
	}

	/* Once, when it is chosen: a light from the edge that fades to the accent (S3, the owner,
	   2026-11-21: 2 pixels, 1 pixel still and a light running around it set aside). */
	.slot.is-flashing {
		animation: chosen-flash 0.6s ease-out;
	}

	@keyframes chosen-flash {
		from {
			box-shadow:
				inset 0 0 0 1px var(--highlight),
				inset 0 0 14px color-mix(in srgb, var(--accent) 70%, transparent),
				0 0 14px var(--accent);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.slot.is-flashing {
			animation: none;
		}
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
