<!-- The stats of the item a hint names, as the card of its slot and the box of the Inventory tab
     say them (specs.md, Window layout: the card of a hinted slot): the implicits of a unique above
     a line, its other stats, then the options of a unique of choices under a line, « 4 of these
     14 » and a chip per option, its lines whole in the tooltip of the browser (6f, the owner,
     2026-12-04); what the data lack (« Its stats are not in the data yet », « Not in the game
     data of 0.5.5 »). Nothing for a base or a name the game data can't look up (hasItemStats).
     Its parts are drawn in the place of its parent, 6 pixels apart, the first at its top. -->
<script lang="ts">
	import { t } from '#lib/i18n.ts';
	import { type ItemOnCard, optionLines } from './item-on-card.ts';

	interface Props {
		namedItem: ItemOnCard;
	}

	let { namedItem }: Props = $props();

	const tooltip = $derived(namedItem.kind === 'unique' ? namedItem.tooltip : undefined);
</script>

{#snippet stats(lines: readonly string[])}
	<ul class="stats">
		{#each lines as line, index (index)}
			<li>{line}</li>
		{/each}
	</ul>
{/snippet}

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
	<p class="missing is-unknown">
		{t('warnings-not-in-game-data', { version: namedItem.gameDataVersion })}
	</p>
{/if}

<style>
	/* Its parts 6 pixels apart, the first at the top of its place. */
	.stats,
	.implicits,
	.choice,
	.missing {
		margin: 6px 0 0;
	}

	:is(.stats, .implicits, .choice, .missing):first-child {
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
	.choice:not(.implicits + .choice) {
		padding-top: 6px;
		border-top: 1px solid var(--card-rule);
	}

	.choice-head {
		margin: 0 0 4px;
		color: var(--on-band-weak);
		font-size: 11px;
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		margin: 0;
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
</style>
