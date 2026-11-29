<!-- The card of a skill of the Skills tab (SkillsTab.svelte), in the construction of the cards
     on hover, so that the skills stand out from their supports however many they are:
     - its head in the deep shade, its name in bold, its icon at the right as its badge (the mark
       of its gem when the game data give none);
     - its supports in the darker body, one per line, each with the mark of its gem, its name and
       « NEW » at the right;
     - the skill a spirit gem triggers under them, after « ↳ », with the mark of its gem and never
       its icon (a skill placed as the support of another, as Comet under Cast on Critical);
     - a skill new at the level tagged « NEW » on the top edge of its card, just before its badge
       (T3 of three), its title swept by a light.
     On hover of the badge, the mark or the name of a gem, its card lies just right of it, opaque
     (GemCard.svelte); the mark of the note of a gem after its name, its card just right of the
     mark, opaque, the skill as the place of the note of a support (NoteCard.svelte). -->
<script lang="ts">
	import { besideGem, besideNoteMark } from '#lib/cards/card-placement.ts';
	import type { MarkupText } from '#lib/core.ts';
	import { t } from '#lib/i18n.ts';
	import NoteMark from '#lib/notes/NoteMark.svelte';
	import type { GemAndNoteCards } from './gem-and-note-cards.svelte.ts';
	import GemMark from './GemMark.svelte';
	import { carrierAndRowBoxes } from './gem-on-hover.ts';
	import type { GemOfRow, SkillRow } from './skill-rows.ts';

	interface Props {
		/** The skill of the card, its supports and the skills it triggers. */
		row: SkillRow;
		/** The cards of the gems and of the notes of the tab, one of each open at a time. */
		cards: GemAndNoteCards;
		/** The level shown. */
		level: number;
	}

	let { row, cards, level }: Props = $props();

	const skill = $derived(row.skill);

	/**
	 * The handlers that open the card of a gem just right of its badge, its mark or its name, and
	 * close it, to spread on them.
	 */
	function gemCardHandlers(gem: GemOfRow, listedAs: 'skill' | 'support') {
		return {
			onpointerenter: (event: PointerEvent) => {
				const boxes = carrierAndRowBoxes(event, '.line');
				if (boxes === undefined) return;
				cards.gem.open({
					gem,
					level,
					listedAs,
					over: 'rows',
					position: (card, window) => besideGem(boxes.carrier, card, window)
				});
			},
			onpointerleave: () => cards.gem.closeSoon()
		};
	}

	/** Opens the card of the note of a gem just right of its mark; `place`, the skill of a support. */
	function openNoteCard(
		event: PointerEvent,
		gem: GemOfRow,
		note: MarkupText,
		place: string | undefined
	): void {
		const boxes = carrierAndRowBoxes(event, '.line');
		if (boxes === undefined) return;
		cards.note.open({
			carrierName: gem.name,
			place,
			notes: [note],
			moreNotes: 0,
			over: 'rows',
			position: (card, window) => besideNoteMark(boxes.carrier, card, window)
		});
	}
</script>

{#snippet noteMarkOf(gem: GemOfRow, place?: string)}
	{#if gem.note !== undefined}
		{@const note = gem.note}
		<NoteMark
			onpointerenter={(event) => openNoteCard(event, gem, note, place)}
			onpointerleave={() => cards.note.closeSoon()}
		/>
	{/if}
{/snippet}

<article class={['card', skill.isNew && 'is-new']} aria-label={skill.name}>
	{#if skill.isNew}
		<span class="new-tag">{t('skills-new')}</span>
	{/if}
	<div class="head">
		<h2 class="name skill-name">
			<span {...gemCardHandlers(skill, 'skill')}>{skill.name}</span>
		</h2>
		{@render noteMarkOf(skill)}
		{#if skill.icon === undefined}
			<span class="badge-mark" {...gemCardHandlers(skill, 'skill')}>
				<GemMark gem={skill.gem} />
			</span>
		{:else}
			<img class="badge" src={skill.icon} alt="" {...gemCardHandlers(skill, 'skill')} />
		{/if}
	</div>
	{#if row.supports.length > 0 || row.triggered.length > 0}
		<div class="body">
			{#if row.supports.length > 0}
				<ul class="supports">
					{#each row.supports as support, supportIndex (supportIndex)}
						<li class="line">
							<span class="mark" {...gemCardHandlers(support, 'support')}>
								<GemMark gem={support.gem} />
							</span>
							<span class="name" {...gemCardHandlers(support, 'support')}>{support.name}</span>
							{@render noteMarkOf(support, skill.name)}
							{#if support.isNew}
								<span class="new">{t('skills-new')}</span>
							{/if}
						</li>
					{/each}
				</ul>
			{/if}
			{#each row.triggered as triggered, triggeredIndex (triggeredIndex)}
				<div class="line triggered">
					<span class="hook" aria-hidden="true">↳</span>
					<span class="mark" {...gemCardHandlers(triggered, 'support')}>
						<GemMark gem={triggered.gem} />
					</span>
					<span class="name skill-name" {...gemCardHandlers(triggered, 'support')}
						>{triggered.name}</span
					>
					{@render noteMarkOf(triggered)}
					{#if triggered.isNew}
						<span class="new">{t('skills-new')}</span>
					{/if}
				</div>
			{/each}
		</div>
	{/if}
</article>

<style>
	/* A card: its head in the deep shade, its name, then its badge at the right, a square of 32
	   pixels; its body a step darker. */
	.card {
		position: relative;
		break-inside: avoid;
		margin-bottom: 12px;
		background: var(--card-body);
	}

	.head {
		display: flex;
		align-items: center;
		gap: 5px;
		min-height: 32px;
		padding-left: 10px;
		background: var(--shade-deep);
	}

	.badge {
		flex: none;
		display: block;
		width: 32px;
		height: 32px;
		margin-left: auto;
		object-fit: cover;
	}

	/* The mark of its gem in the place of its badge, in its middle. */
	.badge-mark {
		flex: none;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 32px;
		height: 32px;
		margin-left: auto;
	}

	.body {
		padding: 5px 10px 6px 12px;
	}

	.supports {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.line {
		display: flex;
		align-items: center;
		gap: 5px;
	}

	.supports .line {
		min-height: 21px;
		font-size: 12.5px;
		--gem-mark-margin: 0 2px 0 0;
	}

	.name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		cursor: default;
	}

	/* The mark of a gem, which carries its card on hover. */
	.mark {
		display: inline-flex;
		flex: none;
	}

	.skill-name {
		font-weight: 700;
	}

	/* The name of a skill, a title for a screen reader, in the words of the card. */
	h2 {
		margin: 0;
		font-size: inherit;
	}

	/* The skill a spirit gem triggers, after « ↳ », with its mark. */
	.triggered {
		min-height: 22px;
		margin-top: 2px;
		padding-left: 4px;
	}

	.hook {
		color: var(--weak);
		font-size: 12px;
	}

	/* « NEW » in capitals in the accent, at the right of the line of a support or of a triggered
	   skill. */
	.new {
		margin-left: auto;
		color: var(--accent);
		font-size: 10px;
		font-weight: 800;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}

	/* A skill new at the level: a tag on the top edge of its card, just before its badge, its
	   words in the accent on the darker shade of the body. */
	.new-tag {
		position: absolute;
		z-index: 1;
		top: 0;
		right: 38px;
		transform: translateY(-50%);
		padding: 0 5px;
		border-radius: 2px;
		background: var(--card-body);
		color: var(--accent);
		font-size: 9.5px;
		font-weight: 800;
		letter-spacing: 0.05em;
		line-height: 15px;
		text-transform: uppercase;
		pointer-events: none;
	}

	/* Its title swept by a band of the accent from left to right every 2.5 seconds, in 0.7 second
	   (lightened to white, it didn't show on words already near white); none when the system asks
	   for less motion. */
	@media (prefers-reduced-motion: no-preference) {
		.is-new > .head .skill-name {
			background: linear-gradient(
					100deg,
					var(--text) 38%,
					var(--accent-bright) 50%,
					var(--text) 62%
				)
				100% 0 / 300% 100% no-repeat;
			background-clip: text;
			color: transparent;
			animation: sheen 2.5s ease-in-out infinite;
		}
	}

	@keyframes sheen {
		0% {
			background-position: 100% 0;
		}

		28%,
		100% {
			background-position: 0 0;
		}
	}
</style>
