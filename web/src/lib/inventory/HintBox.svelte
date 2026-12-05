<!-- The box of the hint shown in the Inventory tab, on the pane at the right of its cut (specs.md,
     Window layout: the Inventory tab; js/inventory-detail.js and css/inventory-detail.css of the
     mock-up, P5 of six, 2k2): what the card of its slot says, without a frame nor a line between
     its parts, the words on the pane: the name of its item, 18 pixels, a unique in gold; under it
     its kind (its slot when the game data don't know it); then the line of its levels, a sentence
     in the accent in the words of the cards, and for a weapon or an offhand the tag of its weapon
     set in the look of the switch (R2 of three), a hint upcoming said at the level it comes at
     (« New at level 72 »); the stats of a unique (ItemStats.svelte); the
     text of its author under « From the author », as the card gives it. Its words 640 pixels at
     most in a wide window. -->
<script lang="ts">
	import { levelsWords } from '#lib/cards/levels-words.ts';
	import FromTheAuthor from '#lib/cards/FromTheAuthor.svelte';
	import { t } from '#lib/i18n.ts';
	import AuthorText from '#lib/markup/AuthorText.svelte';
	import { pageGameData } from '#lib/page/game-data.svelte.ts';
	import { weaponSetOf } from './inventory-layout.ts';
	import { hasItemStats, itemKindWords, itemOnCard } from './item-on-card.ts';
	import ItemStats from './ItemStats.svelte';
	import type { BoxHint } from './box-hint.ts';
	import { cellInWords, hintedItemName } from './slot-words.ts';

	interface Props {
		boxHint: BoxHint;
		/** The level shown. */
		level: number;
	}

	let { boxHint, level }: Props = $props();
	const { cell, hint } = $derived(boxHint);
	/** The level its levels are said at: the core says those of a hint upcoming at its own. */
	const levelOfItsWords = $derived(boxHint.kind === 'upcoming' ? boxHint.level : level);

	const item = $derived(hint.onSlot.item);
	const namedItem = $derived(itemOnCard(item, pageGameData.state));
	const weaponSet = $derived(weaponSetOf(cell.slot));
	/** The slot of an item the game data don't know: its weapon set said by its tag. */
	const slotWords = $derived(
		weaponSet === undefined ? cellInWords(cell) : t('slot-name', { slot: cell.slot })
	);
</script>

<div class="hint-box">
	<div class="head">
		<strong class={['name', item.kind === 'unique' && 'is-unique']}>{hintedItemName(item)}</strong>
		<div class="kind">{itemKindWords(namedItem, slotWords)}</div>
		<div class="levels-line">
			<span class="levels">{levelsWords(hint.held, levelOfItsWords)}</span>
			{#if weaponSet !== undefined}
				<span class="weapon-set-tag set-{weaponSet}">
					{t('weapon-set-name', { set: weaponSet })}
				</span>
			{/if}
		</div>
	</div>
	{#if hasItemStats(namedItem)}
		<div class="part"><ItemStats {namedItem} /></div>
	{/if}
	{#if hint.noteUnderItem !== undefined}
		<div class="part">
			<FromTheAuthor />
			<AuthorText text={hint.noteUnderItem} />
		</div>
	{/if}
</div>

<style>
	/* Every part on the left edge of the name, their room alone between them (the owner,
	   2026-11-21: fewer borders). */
	.hint-box {
		padding: 4px 14px 10px;
		font-size: 13px;
		line-height: 1.45;
	}

	.head {
		padding: 6px 0 4px;
	}

	.name {
		display: block;
		font-size: 18px;
		font-weight: 700;
		line-height: 1.3;
	}

	.name.is-unique {
		color: var(--unique);
	}

	.kind {
		color: var(--on-band-weak);
		font-size: 12px;
	}

	.levels-line {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-top: 7px;
		font-size: 12.5px;
	}

	.levels {
		color: var(--accent);
		font-weight: 700;
	}

	/* In the look of the set shown on the switch of the weapon set (WeaponSetSwitch.svelte). */
	.weapon-set-tag {
		display: inline-flex;
		align-items: center;
		height: 20px;
		padding: 0 8px;
		box-shadow: inset 0 0 0 1px var(--slot-line);
		color: var(--set);
		background: color-mix(in srgb, var(--set) 20%, transparent);
		font-size: 11px;
	}

	.set-1 {
		--set: var(--tree-set-1);
	}

	.set-2 {
		--set: var(--tree-set-2);
	}

	.part {
		padding: 10px 0;
	}

	/* A wide window (2k4, from 1,600 pixels): the box over the rest of the tab, its words 640
	   pixels at most. */
	@container window (width >= 1600px) {
		.hint-box {
			max-width: 640px;
		}
	}
</style>
