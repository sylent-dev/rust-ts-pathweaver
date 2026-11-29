<!-- The card of a gem on hover (specs.md, Skills; gemHoverHtml of js/gem-hover.js of the mock-up,
     2j2, 2k), in the construction of every card (HoverCard.svelte):
     - its name, its tags as the game names them as its subtitle, without its kind for now (the
       owner, 2026-11-20, will see how to bring it back), and its icon at the right: the square of
       a skill bare, the disc of a support cut to a square, grown by √2 so that its round edge falls
       outside (the square inscribed in a circle is 71 % of its width);
     - its description from the game data and its levels in words (levels-words.ts);
     - the note of its author with its markup.
     A gem the game data don't know (2j3b): the end of its id, its kind from its place in the file
     as its subtitle, the yellow sticky note « ? » as its art, « Not in the game data of 0.5.5 » in
     the colour of the unknown. A gem not looked up yet, while the game data load or when they
     failed: its name, its levels and its note only. -->
<script lang="ts">
	import { characterLevels } from '#lib/core.ts';
	import HoverCard from '#lib/cards/HoverCard.svelte';
	import { levelsWords } from '#lib/cards/levels-words.ts';
	import type { GemKind } from '#lib/game-data/format.ts';
	import { t } from '#lib/i18n.ts';
	import { loadedGameData, pageGameData } from '#lib/page/game-data.svelte.ts';
	import WarningMark from '#lib/warnings/WarningMark.svelte';
	import { knownGem } from './looked-up-gem.ts';
	import type { GemOfRow } from './skill-rows.ts';

	interface Props {
		gem: GemOfRow;
		/** Where the file lists it: as a skill, or among the supports of one. */
		listedAs: 'skill' | 'support';
		/** The level shown. */
		level: number;
		/** What lies under the card. */
		over: 'rows' | 'tree';
	}

	let { gem, listedAs, level, over }: Props = $props();

	/** The tags that say the kind of a gem, which its subtitle leaves out for now. */
	const KIND_TAGS: ReadonlySet<string> = new Set(['Support', 'Lineage']);

	/** The kinds of gems whose icon is a disc, cut to a square in the card. */
	const ROUND_ICON_KINDS: ReadonlySet<GemKind> = new Set(['support', 'lineage']);

	const known = $derived(knownGem(gem.gem));
	const subtitle = $derived.by(() => {
		if (known !== undefined) {
			return known.tags.filter((tag) => !KIND_TAGS.has(tag)).join(t('cards-tag-separator'));
		}
		if (gem.gem === 'unknown') {
			return listedAs === 'skill' ? t('cards-skill-gem') : t('cards-support-gem');
		}
		return undefined;
	});
	const notInGameData = $derived(
		t('warnings-not-in-game-data', { version: loadedGameData(pageGameData.state)?.version ?? '' })
	);
</script>

{#snippet icon()}
	{#if gem.gem === 'unknown'}
		<WarningMark explanation={notInGameData} />
	{:else if gem.icon !== undefined}
		<img
			class={['icon', known !== undefined && ROUND_ICON_KINDS.has(known.kind) && 'is-round']}
			src={gem.icon}
			alt=""
		/>
	{/if}
{/snippet}

{#snippet body()}
	{#if gem.gem === 'unknown'}
		<p class="unknown">{notInGameData}</p>
	{:else if known?.description !== undefined}
		<p class="description">{known.description}</p>
	{/if}
	<p class="levels">{levelsWords(gem, level, characterLevels())}</p>
{/snippet}

<HoverCard
	title={gem.name}
	{subtitle}
	{over}
	art={gem.gem === 'unknown' || gem.icon !== undefined ? icon : undefined}
	{body}
	note={gem.note}
/>

<style>
	.icon {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	/* √2: the round edge of the disc falls outside the square. */
	.icon.is-round {
		transform: scale(1.4142);
	}

	p {
		margin: 6px 0 0;
	}

	p:first-child {
		margin-top: 0;
	}

	/* In the yellow of the sticky note (--unknown-text): red would read as « gone », as in the
	   window of what changes (the owner, 2026-11-20). */
	.unknown {
		color: var(--unknown-text);
	}

	.levels {
		color: var(--on-band-weak);
		font-size: 11px;
	}
</style>
