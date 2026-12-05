<!-- The Inventory tab of a build (specs.md, Window layout: the Inventory tab; js/inventory-tab.js
     and css/inventory-tab.css of the mock-up, H1 of 2k2): the slots as in the game, where the right
     column of the Overview only has room for the drawing. As high as the Overview, scrolling
     inside, on the graph paper of the blocks, cut in two from top to bottom without a line at the
     cut: on the left, 460 pixels, the drawing at 44 pixels a cell, 32 pixels from the edge, without
     a title, the switch of the weapon set alone at its right, the slots it has no place for under
     it, then the hints that come after the level (UpcomingHints.svelte) down to its bottom; on the
     right, a pane as dark as a slot, the graph paper showing under it, and on it the box of the
     hint shown (HintBox.svelte): the one chosen by a click on a slot or a tile; at first, the hint
     new at the level, else the first; nor does the box follow the pointer, which crosses other
     slots on its way to it. From a window of 1,600 pixels, the drawing at 56 pixels a cell (2k4).
     No card on hover: the box says the hint. A file whose hints name no gear: its slots empty, without the switch, nothing in the
     box. -->
<script lang="ts">
	import { onDestroy } from 'svelte';
	import type { ReadBuild } from '#lib/core.ts';
	import { chosenHint } from '#lib/page/chosen-hint.svelte.ts';
	import { charmsOfTheGame, pageGameData } from '#lib/page/game-data.svelte.ts';
	import { shownWeaponSet } from '#lib/page/weapon-set.svelte.ts';
	import HintBox from './HintBox.svelte';
	import { isShownWithWeaponSet } from './inventory-layout.ts';
	import InventoryDrawing from './InventoryDrawing.svelte';
	import type { SlotChoice } from './slot-choice.ts';
	import { hintOfTheBox, isShownUpcoming } from './box-hint.ts';
	import UnplacedSlots from './UnplacedSlots.svelte';
	import UpcomingHints from './UpcomingHints.svelte';
	import WeaponSetSwitch from './WeaponSetSwitch.svelte';

	interface Props {
		build: Pick<ReadBuild, 'kept' | 'totals'>;
		/** The level shown. */
		level: number;
	}

	let { build, level }: Props = $props();

	pageGameData.startLoad();

	const namesGear = $derived(build.totals.hints > 0);
	const charms = $derived(charmsOfTheGame(pageGameData.state));
	/** Asked of the core at each level, not at each change of the weapon set. */
	const inventory = $derived(build.kept.inventoryAt(level, charms));
	/** Of both weapon sets, each tile saying its own. */
	const upcomingHints = $derived(build.kept.upcomingHintsAfter(level, charms).hints);
	const cellsOfTheSet = $derived(
		inventory.cells.filter(({ cell }) => isShownWithWeaponSet(cell.slot, shownWeaponSet.current))
	);
	const boxHint = $derived(hintOfTheBox(cellsOfTheSet, upcomingHints, chosenHint.current));
	/** Only a slot that draws the hint just chosen flashes, never one shown at first instead. */
	const flashesTheSlotShown = $derived(
		chosenHint.isJustChosen && boxHint?.kind === 'atLevel' && boxHint.isChosen
	);
	// A hint just chosen that no slot draws (a tile, a line of the changes whose slot draws another
	// hint) settles at once: its slot would flash later, when the level brings it.
	$effect(() => {
		if (chosenHint.isJustChosen && !flashesTheSlotShown) {
			chosenHint.settle();
		}
	});
	// A tab left during the flash settles it, which its slot would play again when shown again.
	onDestroy(() => {
		chosenHint.settle();
	});
	const slotChoice: SlotChoice = {
		get shownCell() {
			return boxHint?.kind === 'atLevel' ? boxHint.cell : undefined;
		},
		get isJustChosen() {
			return flashesTheSlotShown;
		},
		choose: (cell) => {
			chosenHint.choose({ kind: 'slot', cell });
		},
		settle: () => {
			chosenHint.settle();
		}
	};
</script>

<div class="inventory-tab">
	<div class="inventory graph-paper">
		<div class="drawing-half">
			<div class="head">
				{#if namesGear}<WeaponSetSwitch />{/if}
			</div>
			<div class="drawing">
				<InventoryDrawing
					cells={cellsOfTheSet}
					weaponSet={shownWeaponSet.current}
					choice={slotChoice}
				/>
			</div>
			<UnplacedSlots cells={cellsOfTheSet} weaponSet={shownWeaponSet.current} choice={slotChoice} />
			<UpcomingHints
				hints={upcomingHints}
				isShown={(upcoming) => isShownUpcoming(boxHint, upcoming)}
				choose={({ hint, level }) => {
					chosenHint.choose({ kind: 'upcoming', hint: hint.onSlot, level });
				}}
			/>
		</div>
		<div class="hint-pane">
			{#if boxHint !== undefined}<HintBox {boxHint} {level} />{/if}
		</div>
	</div>
</div>

<style>
	.inventory-tab {
		height: var(--build-tab-height);
		overflow-y: auto;
		box-sizing: border-box;
		background: var(--side-column);
		scrollbar-width: thin;
	}

	.inventory {
		display: flex;
		box-sizing: border-box;
		min-height: 100%;
		font-size: 13px;
	}

	/* The cut at 460 pixels (the owner, 2026-11-21, on a slider). */
	.drawing-half {
		--cell-pixels: 44px;
		/* Its padding at the left, which the block of « Upcoming » crosses to reach the edge. */
		--edge-pixels: 32px;
		/* The drawing nine cells a side (DRAWING_SIDE_UNITS / UNITS_PER_CELL, inventory-layout.ts). */
		--drawing-pixels: calc(9 * var(--cell-pixels));
		display: flex;
		flex: none;
		flex-direction: column;
		box-sizing: border-box;
		width: 460px;
		padding: 18px 0 0 var(--edge-pixels);
	}

	/* No title (T2, the owner, 2026-11-21: the band above says the level), the switch alone at the
	   right of the drawing. */
	.head {
		display: flex;
		justify-content: flex-end;
		width: var(--drawing-pixels);
		min-height: 22px;
	}

	.drawing {
		margin-top: 8px;
	}

	.hint-pane {
		flex: 1;
		min-width: 0;
		padding: 18px 20px 24px;
		background: var(--pane);
	}

	/* A wide window (2k4, from 1,600 pixels): the drawing at 56 pixels a cell (504 pixels). */
	@container window (width >= 1600px) {
		.drawing-half {
			--cell-pixels: 56px;
			width: 568px;
		}
	}
</style>
