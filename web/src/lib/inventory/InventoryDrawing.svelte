<!-- The drawing of the inventory at a level, for one weapon set (specs.md, Window layout: the
     drawing; js/side-inventory.js of the mock-up, inventoryDrawing): the slots as in the game,
     each a box with square corners, darker than its place with a line of 1 pixel, holding the
     item of its hint (ItemInSlot), its words where the box is two cells wide; an empty slot its
     name in the weak grey where it fits, and in its tooltip; a hinted slot does what its action
     says (slot-action.ts): opens the card of its hint on hover (the drawer of the Overview), or is
     chosen by a click (the Inventory tab), where the slot whose hint the box shows has an edge of
     1 pixel in the accent, which flashes once when it is chosen, at once when the system asks for
     less motion (S3, the owner, 2026-11-21); under the pointer, a slot's edge a little lighter.

     Its custom property, which its place sets:
     - --cell-pixels: the side of a cell of the game, 32px (the drawer of the Overview); the
       Inventory tab sets 44px, 56px in a wide window, which a container query of its place
       chooses. -->
<script lang="ts">
	import { t } from '#lib/i18n.ts';
	import { pageGameData } from '#lib/page/game-data.svelte.ts';
	import { cellKey } from './inventory-cells.ts';
	import {
		type DrawnSlot,
		DRAWING_SIDE_UNITS,
		hasRoomForWords,
		UNITS_PER_CELL
	} from './inventory-layout.ts';
	import ItemInSlot from './ItemInSlot.svelte';
	import { isShownCell, settlesAfterItsFlash } from './slot-choice.ts';
	import { slotContent } from './slot-content.ts';
	import { cellInWords, hintedItemName } from './slot-words.ts';
	import { choiceOfSlots, explainsTheNote, hoverOfSlots, type SlotAction } from './slot-action.ts';

	interface Props {
		/** The boxes of the weapon set shown, each with the hinted cell it draws (slotsOfTheSet). */
		boxes: readonly DrawnSlot[];
		/** What a hinted slot does: opens its card on hover, or chooses its hint by a click. */
		action: SlotAction;
	}

	let { boxes, action }: Props = $props();
	const hoverOf = $derived(hoverOfSlots(action));
	const choice = $derived(choiceOfSlots(action));

	/**
	 * A length of the layout at the side of a cell its place sets, rounded so that the edges fall on
	 * whole pixels.
	 */
	const pixels = (units: number): string =>
		`round(calc(${units} * var(--cell-pixels, 32px) / ${UNITS_PER_CELL}), 1px)`;
</script>

<div
	class="drawing"
	style:width={pixels(DRAWING_SIDE_UNITS)}
	style:height={pixels(DRAWING_SIDE_UNITS)}
>
	{#each boxes as { box, hintedCell } (cellKey(box.cell))}
		{@const room = hasRoomForWords(box) ? 'words' : 'mark'}
		{@const content = hintedCell && slotContent(hintedCell.shown.onSlot.item, pageGameData.state)}
		{@const slotName = t('slot-name', { slot: box.cell.slot })}
		{@const choiceOfTheSlot = hintedCell && choice}
		{@const isShown = isShownCell(choice, box.cell)}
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
				<ItemInSlot {content} {room} explainsTheNote={explainsTheNote(action)} />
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
		box-shadow: var(--slot-line-hover);
	}

	/* The sticky note « ? » pinned over the corner of the box. */
	.slot.is-unknown {
		overflow: visible;
	}

	.empty-name {
		color: var(--weak);
		font-size: var(--size-label);
		opacity: 0.7;
	}
</style>
