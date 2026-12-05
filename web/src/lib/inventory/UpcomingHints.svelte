<!-- The hints that come after the level, « Upcoming » under the drawing of the Inventory tab
     (specs.md, Window layout: the Inventory tab; js/inventory-later.js and css/inventory-later.css
     of the mock-up, H2 of 2k2): a block of its own, across the left half of the tab and down to its
     bottom, in the background of the drawer of the Overview (the page and its graph paper, its
     light from the bottom right); 14 pixels between its title and its tiles. A tile per hint, by
     the level it comes at, in two columns the width of the drawing, 38 pixels high, dark: its
     thumbnail the whole height of the tile, darker, without the line of a slot (D3); its name, a
     unique in its gold; under it its level in the accent and its slot in words. Nothing at all
     when nothing comes: no title, no « nothing » (the owner, 2026-11-21: noise). -->
<script lang="ts">
	import type { ShownUpcomingHint } from '#lib/core.ts';
	import { t } from '#lib/i18n.ts';
	import { pageGameData } from '#lib/page/game-data.svelte.ts';
	import ItemInSlot from './ItemInSlot.svelte';
	import { slotContent } from './slot-content.ts';
	import { cellInWords, hintedItemName } from './slot-words.ts';

	interface Props {
		/** The hints that come after the level, by the level they come at. */
		hints: readonly ShownUpcomingHint[];
	}

	let { hints }: Props = $props();
</script>

{#if hints.length > 0}
	<div class="upcoming graph-paper">
		<h3 class="title title-font">{t('inventory-upcoming')}</h3>
		<ul class="tiles">
			<!-- By their place: two hints may come on one cell at one level. -->
			{#each hints as { level, cell, hint }, index (index)}
				{@const item = hint.onSlot.item}
				<li class="tile">
					<span class="thumbnail">
						<ItemInSlot content={slotContent(item, pageGameData.state)} room="mark" />
					</span>
					<span class="words">
						<span class={['name', item.kind === 'unique' && 'is-unique']}>
							{hintedItemName(item)}
						</span>
						<span class="level-and-slot">
							<b class="level">{level}</b>{t('cards-separator')}{cellInWords(cell)}
						</span>
					</span>
				</li>
			{/each}
		</ul>
	</div>
{/if}

<style>
	/* From the left edge of the tab, under the slots, down to its bottom (the place of the
	   drawing, 32 pixels from the edge, given back). */
	.upcoming {
		flex: 1;
		margin: 22px 0 0 -32px;
		padding: 16px 32px 24px;
		background: var(--drawer-image), var(--page);
	}

	/* As much room under the title as under « Inventory » in the drawer of the Overview (the owner,
	   2026-11-21). */
	.title {
		margin: 0 0 14px;
		font-size: 14px;
	}

	.tiles {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.tile {
		display: flex;
		align-items: center;
		gap: 9px;
		min-width: 0;
		height: 38px;
		padding-right: 6px;
		background: var(--inset);
		--free-note-size: 18px;
	}

	.thumbnail {
		display: grid;
		flex: none;
		place-items: center;
		box-sizing: border-box;
		width: 38px;
		height: 38px;
		padding: 3px;
		background: var(--inset-strong);
	}

	.words {
		display: flex;
		flex-direction: column;
		min-width: 0;
		line-height: 1.25;
	}

	/* The name a little faded, a unique always in its gold (the owner, 2026-11-21: the gold says
	   what the item is). */
	.name {
		overflow: hidden;
		color: color-mix(in srgb, var(--text) 85%, transparent);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.name.is-unique {
		color: var(--unique);
	}

	.level-and-slot {
		overflow: hidden;
		color: var(--on-band-weak);
		font-size: 11px;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.level {
		color: var(--accent);
	}
</style>
