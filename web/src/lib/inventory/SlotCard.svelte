<!-- The card of a hinted slot on hover (specs.md, Window layout: the card of a hinted slot;
     slotHoverHtml of js/slot-hover.js of the mock-up, 2j3, 2k, 6f), in the construction of every
     card (HoverCard.svelte), without art (the owner, 2026-11-21: a staff doesn't fit a square):
     - its title, the name of the item, a unique in gold; its subtitle, its kind (« Staff »), for a
       unique its kind and its base (« Unique gloves · Fine Bracers »), its slot when the game data
       don't know the item;
     - in its body, the implicits of a unique above a line, its other stats, then the options of a
       unique of choices under a line, « 4 of these 14 » and a chip per option, its lines whole in
       the tooltip of the browser (6f, the owner, 2026-12-04); what the data lack (« Its stats are
       not in the data yet », « Not in the game data of 0.5.5 »); the slot and the levels of the
       hint, the slot left out when the subtitle says it;
     - the note of its author under « From the author », without the numbers at the start of its
       lines and the line that names its item, which the core takes off. -->
<script lang="ts">
	import HoverCard from '#lib/cards/HoverCard.svelte';
	import { levelsWords } from '#lib/cards/levels-words.ts';
	import { t } from '#lib/i18n.ts';
	import { loadedGameData, pageGameData } from '#lib/page/game-data.svelte.ts';
	import { isKnownItem, itemOnCard, optionLines } from './item-on-card.ts';
	import type { SlotOnHover } from './slot-on-hover.ts';

	interface Props {
		card: Omit<SlotOnHover, 'position'>;
	}

	let { card }: Props = $props();
	const { hint, slot, level, over } = $derived(card);

	const namedItem = $derived(itemOnCard(hint.onSlot.item, pageGameData.state));
	const slotName = $derived(t('slot-name', { slot }));
	const title = $derived(
		hint.onSlot.item.kind === 'unnamed' ? t('inventory-hint-without-text') : hint.onSlot.item.name
	);
	const subtitle = $derived.by(() => {
		switch (namedItem.kind) {
			case 'unique': {
				// The item classes of the game data are in English, capitalized (« Gloves »).
				const kind = t('slot-card-unique-kind', { kind: namedItem.itemClass.toLowerCase() });
				return namedItem.tooltip === undefined
					? kind
					: `${kind}${t('cards-separator')}${namedItem.tooltip.base}`;
			}
			case 'base':
				return namedItem.itemClass;
			case 'unknown-unique':
			case 'not-looked-up':
				return slotName;
		}
	});
	const tooltip = $derived(namedItem.kind === 'unique' ? namedItem.tooltip : undefined);
	const slotAndLevels = $derived(
		isKnownItem(namedItem)
			? `${slotName}${t('cards-separator')}${levelsWords(hint.held, level)}`
			: levelsWords(hint.held, level)
	);
	const notInGameData = $derived(
		t('warnings-not-in-game-data', { version: loadedGameData(pageGameData.state)?.version ?? '' })
	);
</script>

{#snippet stats(lines: readonly string[])}
	<ul class="stats">
		{#each lines as line, index (index)}
			<li>{line}</li>
		{/each}
	</ul>
{/snippet}

{#snippet body()}
	{#if tooltip !== undefined}
		{#if tooltip.implicits.length > 0}
			<div class="implicits">{@render stats(tooltip.implicits)}</div>
		{/if}
		{#if tooltip.explicits.length > 0}
			{@render stats(tooltip.explicits)}
		{/if}
		{#each tooltip.choices ?? [] as choice, index (index)}
			<div class="choice">
				<p class="choice-head">
					{t('slot-card-choice', { chosen: choice.chosenCount, options: choice.options.length })}
				</p>
				<p class="chips">
					{#each choice.options as option (option.name)}
						<span class="chip" title={optionLines(option)}>{option.name}</span>
					{/each}
				</p>
			</div>
		{/each}
	{:else if namedItem.kind === 'unique'}
		<p class="missing">{t('slot-card-stats-missing')}</p>
	{:else if namedItem.kind === 'unknown-unique'}
		<p class="missing is-unknown">{notInGameData}</p>
	{/if}
	<p class="slot-and-levels">{slotAndLevels}</p>
{/snippet}

<HoverCard
	{title}
	{subtitle}
	{over}
	{body}
	notes={hint.note === undefined ? [] : [hint.note]}
	--title-colour={namedItem.kind === 'unique' ? 'var(--unique)' : 'var(--on-band)'}
/>

<style>
	/* What the body holds starts at its top, its parts 6 pixels apart. */
	.stats,
	.implicits,
	.choice,
	p {
		margin: 6px 0 0;
	}

	:is(.stats, .implicits, .choice, p):first-child {
		margin-top: 0;
	}

	.stats {
		padding: 0;
		list-style: none;
	}

	.stats li + li {
		margin-top: 3px;
	}

	/* Above a line, as in the game. */
	.implicits {
		padding-bottom: 5px;
		border-bottom: 1px solid var(--card-rule);
	}

	/* Under a line, as the implicits are above one; right under the implicits (a unique without
	   other stats: Rite of Passage), the line of the implicits is enough. */
	.choice {
		padding-top: 6px;
		border-top: 1px solid var(--card-rule);
	}

	.implicits + .choice {
		padding-top: 0;
		border-top: 0;
	}

	.choice-head {
		margin-bottom: 4px;
		color: var(--on-band-weak);
		font-size: 11px;
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		margin-top: 0;
	}

	/* Its name in the shade of the head of the card; its lines in its tooltip, the only thing to
	   do on it. */
	.chip {
		padding: 1px 6px;
		border-radius: 2px;
		background: var(--shade-deep);
		font-size: 11px;
		cursor: default;
	}

	.missing {
		color: var(--on-band-weak);
	}

	/* In the yellow of the sticky note (--unknown-text), as on the card of an unknown gem. */
	.missing.is-unknown {
		color: var(--unknown-text);
	}

	.slot-and-levels {
		color: var(--on-band-weak);
		font-size: 11px;
	}
</style>
