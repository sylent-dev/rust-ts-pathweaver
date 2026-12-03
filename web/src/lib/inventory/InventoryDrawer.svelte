<!-- The inventory of the right column of the Overview, a drawer at its bottom (specs.md, Window
     layout: Inventory; js/side-overflow.js and css/side-inventory.css of the mock-up, 2j4): its
     bar, always there and never moving, on the page and its graph paper with its light from the
     bottom right: « Inventory », the switch of the weapon set, then a thumbnail of 32 pixels per
     hinted slot of the set, eight a row from the edge of the drawing to the right edge of the
     switch, the rows as far apart as the thumbnails. A file whose hints name no gear: the bar
     without the switch, saying so. The drawing that unrolls from the bar is to come (6e2). -->
<script lang="ts">
	import type { CharmsOfTheGame, ReadBuild } from '#lib/core.ts';
	import { t } from '#lib/i18n.ts';
	import { tabName } from '#lib/page/build-tab.svelte.ts';
	import { loadedGameData, pageGameData } from '#lib/page/game-data.svelte.ts';
	import { shownWeaponSet } from '#lib/page/weapon-set.svelte.ts';
	import { isShownWithWeaponSet } from './inventory-layout.ts';
	import ItemInSlot from './ItemInSlot.svelte';
	import { slotContent } from './slot-content.ts';
	import WeaponSetSwitch from './WeaponSetSwitch.svelte';

	interface Props {
		build: Pick<ReadBuild, 'kept' | 'totals'>;
		/** The level shown. */
		level: number;
	}

	let { build, level }: Props = $props();

	pageGameData.startLoad();

	/**
	 * No charm known while the game data load or when they couldn't: the charms Maxroll writes in
	 * `Trinket1` stay there, among the slots the drawing has no place for.
	 */
	const NO_CHARMS: CharmsOfTheGame = { bases: [], uniques: [] };

	const namesGear = $derived(build.totals.hints > 0);
	const charms = $derived(loadedGameData(pageGameData.state)?.charms ?? NO_CHARMS);
	const cellsOfTheSet = $derived(
		build.kept
			.inventoryAt(level, charms)
			.cells.filter(({ cell }) => isShownWithWeaponSet(cell.slot, shownWeaponSet.current))
	);
</script>

<div class="drawer graph-paper">
	<div class="head">
		<h2 class="title title-font">{tabName('inventory')}</h2>
		{#if namesGear}<WeaponSetSwitch />{/if}
	</div>
	{#if namesGear}
		<div class="thumbnails">
			{#each cellsOfTheSet as { cell, shown } (`${cell.slot} ${cell.column} ${cell.row}`)}
				<span class="thumbnail">
					<ItemInSlot content={slotContent(shown.onSlot.item, pageGameData.state)} room="mark" />
				</span>
			{/each}
		</div>
	{:else}
		<p class="no-gear">{t('inventory-no-gear')}</p>
	{/if}
</div>

<style>
	.drawer {
		--sets-inset: 6px;
		padding: 10px 12px 12px 14px;
		background: var(--drawer-image), var(--page);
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
