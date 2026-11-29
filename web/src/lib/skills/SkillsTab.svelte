<!-- The Skills tab (specs.md, Window layout; js/skills-tab.js of the mock-up, K6, 2k): the skills
     at the level in the order of the file, each with its supports written out, where the right
     column of the Overview only has room for their marks. A small card per skill, in three
     columns, in the construction of the cards on hover, so that the skills stand out from their
     supports however many they are:
     - its head in the deep shade, its name in bold, its icon at the right as its badge (the mark
       of its gem when the game data give none);
     - its supports in the darker body, one per line, each with the mark of its gem, its name and
       « NEW » at the right;
     - the skill a spirit gem triggers under them, after « ↳ », with the mark of its gem and never
       its icon (a skill placed as the support of another, as Comet under Cast on Critical);
     - a skill new at the level tagged « NEW » on the top edge of its card, just before its badge
       (T3 of three), its title swept by a light.
     As high as the Overview, it scrolls inside when its skills don't fit, on the graph paper of the
     blocks to its end; from a window of 1,600 pixels, four columns, 1,280 pixels at most, in the
     middle (2k4). On hover of the badge, the mark or the name of a gem, its card lies just right
     of it, opaque (GemCard.svelte); the mark of the note of a gem after its name, its card just
     right of the mark, opaque, the skill as the place of the note of a support (NoteCard.svelte). -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { CardOnHover } from '#lib/cards/card-on-hover.svelte.ts';
	import { besideGem, besideNoteMark } from '#lib/cards/card-placement.ts';
	import PinnedCard from '#lib/cards/PinnedCard.svelte';
	import type { MarkupText, ReadBuild } from '#lib/core.ts';
	import { t } from '#lib/i18n.ts';
	import NoteCard from '#lib/notes/NoteCard.svelte';
	import NoteMark from '#lib/notes/NoteMark.svelte';
	import type { NoteOnHover } from '#lib/notes/note-on-hover.ts';
	import { pageGameData } from '#lib/page/game-data.svelte.ts';
	import GemCard from './GemCard.svelte';
	import GemMark from './GemMark.svelte';
	import { boxesUnderPointer, type GemOnHover } from './gem-on-hover.ts';
	import { type GemOfRow, skillRows } from './skill-rows.ts';

	interface Props {
		build: Pick<ReadBuild, 'kept'>;
		/** The level shown. */
		level: number;
	}

	let { build, level }: Props = $props();

	pageGameData.load().catch(() => undefined);

	// Apart from the rows, so that the game data, once there, name the gems without asking the
	// core again.
	const shown = $derived(build.kept.skillsAt(level));
	const rows = $derived(skillRows(shown, pageGameData.state));

	/** The card of a gem or of a note, one at a time. */
	const rowCard = new CardOnHover<GemOnHover | NoteOnHover>();
	// What carries the card may now be another gem, or gone: the card closes with the rows.
	$effect(() => {
		void rows;
		untrack(() => rowCard.close());
	});

	/** What opens the card of a gem just right of its badge, its mark or its name, to spread on it. */
	function cardCarrier(gem: GemOfRow, listedAs: 'skill' | 'support') {
		return {
			onpointerenter: (event: PointerEvent) => {
				const boxes = boxesUnderPointer(event, '.line');
				if (boxes === undefined) return;
				rowCard.open({
					kind: 'gem',
					gem,
					listedAs,
					over: 'rows',
					position: (card, window) => besideGem(boxes.carrier, card, window)
				});
			},
			onpointerleave: () => rowCard.closeSoon()
		};
	}

	/** Opens the card of the note of a gem just right of its mark; `place`, the skill of a support. */
	function openNoteCard(
		event: PointerEvent,
		gem: GemOfRow,
		note: MarkupText,
		place: string | undefined
	): void {
		const boxes = boxesUnderPointer(event, '.line');
		if (boxes === undefined) return;
		rowCard.open({
			kind: 'note',
			head: gem.name,
			place,
			note,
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
			onpointerleave={() => rowCard.closeSoon()}
		/>
	{/if}
{/snippet}

<div class="skills-tab">
	<div class="cards graph-paper">
		{#each rows as row, index (index)}
			{@const skill = row.skill}
			<article class={['card', skill.isNew && 'is-new']} aria-label={skill.name}>
				{#if skill.isNew}
					<span class="new-tag">{t('skills-new')}</span>
				{/if}
				<div class="head">
					<h2 class="name skill-name">
						<span {...cardCarrier(skill, 'skill')}>{skill.name}</span>
					</h2>
					{@render noteMarkOf(skill)}
					{#if skill.icon === undefined}
						<span class="badge-mark" {...cardCarrier(skill, 'skill')}>
							<GemMark gem={skill.gem} />
						</span>
					{:else}
						<img class="badge" src={skill.icon} alt="" {...cardCarrier(skill, 'skill')} />
					{/if}
				</div>
				{#if row.supports.length > 0 || row.triggered.length > 0}
					<div class="body">
						{#if row.supports.length > 0}
							<ul class="supports">
								{#each row.supports as support, supportIndex (supportIndex)}
									<li class="line">
										<span class="mark" {...cardCarrier(support, 'support')}>
											<GemMark gem={support.gem} />
										</span>
										<span class="name" {...cardCarrier(support, 'support')}>{support.name}</span>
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
								<span class="mark" {...cardCarrier(triggered, 'support')}>
									<GemMark gem={triggered.gem} />
								</span>
								<span class="name skill-name" {...cardCarrier(triggered, 'support')}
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
		{/each}
	</div>
</div>

<PinnedCard card={rowCard}>
	{#snippet children(content)}
		{#if content.kind === 'gem'}
			<GemCard gem={content.gem} listedAs={content.listedAs} {level} over={content.over} />
		{:else}
			<NoteCard card={content} />
		{/if}
	{/snippet}
</PinnedCard>

<style>
	.skills-tab {
		height: var(--build-tab-height);
		overflow-y: auto;
		box-sizing: border-box;
		background: var(--side-column);
		scrollbar-width: thin;
	}

	/* The graph paper on the content rather than on the box that scrolls, so that it runs to its
	   end. */
	.cards {
		box-sizing: border-box;
		min-height: 100%;
		padding: 18px 20px 24px;
		columns: 3;
		column-gap: 28px;
		font-size: 13px;
		--gem-mark-margin: 0;
	}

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

	/* A wide window (2k4, from 1,600 pixels): four columns, 1,280 pixels at most, in the middle;
	   the graph paper to the edges. */
	@container window (width >= 1600px) {
		.cards {
			columns: 4;
			padding-inline: max(20px, calc((100% - 1280px) / 2));
		}
	}
</style>
