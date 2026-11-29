<!-- The skills of the right column of the Overview (specs.md, Window layout; js/side-skills.js of
     the mock-up, 2j2): the title Skills, which leads to the Skills tab, then a row per skill that
     applies at the level, in the order of the file: the mark of its gem, its name, and the marks
     of its supports at the right, in the order of the file; the skill a spirit gem triggers in a
     row of its own under it, after « ↳ ». Nothing in a row marks what is new, which « New at N »
     says just above: when the level changes, the gems that come light up to white, grow and come
     back in 400 ms (flash.ts); the gem of the line of « New at N » under the pointer grows and
     lights up in its row. The rows take the room the column leaves them, its height; past it, the
     last skills fold, a skill with the rows it triggers, under « and N more skills » in the accent,
     a link to the Skills tab (2j4): the rows folded keep their place unseen, so that the room is
     measured on rows that never move, and the link lies under the last one shown. On hover of
     the mark or the name of a skill, its card lies left of the column, over the tree, see-through;
     on hover of the mark of a support, just above its row, opaque, so that the pointer goes from
     one support to the next (GemCard.svelte). The mark of the note of a skill after its name, its
     card left of the column, centred on the mark (NoteCard.svelte). -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { CardOnHover } from '#lib/cards/card-on-hover.svelte.ts';
	import { aboveSupport, besideColumn } from '#lib/cards/card-placement.ts';
	import PinnedCard from '#lib/cards/PinnedCard.svelte';
	import type { MarkupText, ReadBuild } from '#lib/core.ts';
	import { t } from '#lib/i18n.ts';
	import type { GemOfLine } from '#lib/level/change-lines.ts';
	import { flash, LevelWatch, tokenAt } from '#lib/overview/flash.ts';
	import { shownTab } from '#lib/page/build-tab.svelte.ts';
	import NoteCard from '#lib/notes/NoteCard.svelte';
	import NoteMark from '#lib/notes/NoteMark.svelte';
	import type { NoteOnHover } from '#lib/notes/note-on-hover.ts';
	import { pageGameData } from '#lib/page/game-data.svelte.ts';
	import { MORE_SKILLS_LINE_PIXELS, shownSkillCount } from './folded-skills.ts';
	import GemCard from './GemCard.svelte';
	import GemMark from './GemMark.svelte';
	import { boxesUnderPointer, type GemOnHover } from './gem-on-hover.ts';
	import { type GemOfRow, skillRows } from './skill-rows.ts';

	interface Props {
		build: Pick<ReadBuild, 'kept'>;
		/** The level shown. */
		level: number;
		/** The gem lit from its line of « New at N », none without one. */
		litGem: GemOfLine | undefined;
		/** The right column, whose left edge the card of a skill lies beside. */
		column: HTMLElement | undefined;
	}

	let { build, level, litGem, column }: Props = $props();

	pageGameData.load().catch(() => undefined);

	// Apart from the rows, so that the game data, once there, name the gems without asking the
	// core again.
	const shown = $derived(build.kept.skillsAt(level));
	const rows = $derived(skillRows(shown, pageGameData.state));

	/** Whether a gem of the row of a skill is the gem lit. */
	function isLit(gemId: string, skillId: string): boolean {
		return litGem?.id === gemId && litGem.skillId === skillId;
	}

	/** The card of a gem or of a note, one at a time. */
	const rowCard = new CardOnHover<GemOnHover | NoteOnHover>();
	// What carries the card may now be another gem, or gone: the card closes with the rows.
	$effect(() => {
		void rows;
		untrack(() => rowCard.close());
	});

	/** Opens the card of a skill, or of the skill a spirit gem triggers, left of the column. */
	function openSkillCard(event: PointerEvent, gem: GemOfRow, listedAs: 'skill' | 'support'): void {
		const boxes = boxesUnderPointer(event, '.skill');
		const columnBox = (column ?? room)?.getBoundingClientRect();
		if (boxes === undefined || columnBox === undefined) return;
		rowCard.open({
			kind: 'gem',
			gem,
			listedAs,
			over: 'tree',
			position: (card, window) => besideColumn(columnBox, boxes.row, card, window)
		});
	}

	/** Opens the card of the note of a gem just left of the column, centred on its mark. */
	function openNoteCard(event: PointerEvent, gem: GemOfRow, note: MarkupText): void {
		const boxes = boxesUnderPointer(event, '.skill');
		const columnBox = (column ?? room)?.getBoundingClientRect();
		if (boxes === undefined || columnBox === undefined) return;
		rowCard.open({
			kind: 'note',
			head: gem.name,
			place: undefined,
			note,
			over: 'tree',
			position: (card, window) => besideColumn(columnBox, boxes.carrier, card, window)
		});
	}

	/** Opens the card of a support just above its row, its right edge on its mark. */
	function openSupportCard(event: PointerEvent, gem: GemOfRow): void {
		const boxes = boxesUnderPointer(event, '.skill');
		if (boxes === undefined) return;
		rowCard.open({
			kind: 'gem',
			gem,
			listedAs: 'support',
			over: 'rows',
			position: (card, window) => aboveSupport(boxes.carrier, boxes.row, card, window)
		});
	}

	let room = $state<HTMLElement>();
	let list = $state<HTMLElement>();
	/** How many skills are shown, those after them folded; all of them until measured. */
	let shownCount = $state(Infinity);
	/** Where the line of « and N more skills » lies, in pixels from the top of the room. */
	let moreTop = $state(0);
	const foldedCount = $derived(Math.max(rows.length - shownCount, 0));

	/** Folds the skills that don't fit in the room, from where their rows end. */
	function fold(roomElement: HTMLElement, listElement: HTMLElement): void {
		const top = roomElement.getBoundingClientRect().top;
		const skillBottoms: number[] = [];
		for (const row of listElement.children) {
			const bottom = row.getBoundingClientRect().bottom - top;
			if (row instanceof HTMLElement && row.dataset.triggered === undefined) {
				skillBottoms.push(bottom);
			} else if (skillBottoms.length > 0) {
				skillBottoms[skillBottoms.length - 1] = bottom;
			}
		}
		// Read from a constant, not from the state just written, which the effect that calls it
		// would then depend on.
		const count = shownSkillCount(skillBottoms, roomElement.clientHeight);
		shownCount = count;
		moreTop = skillBottoms[count - 1] ?? 0;
	}

	// Measured again when the rows change, and when the room does: « New at N » above it changes
	// its height with the level.
	$effect(() => {
		void rows;
		const [roomElement, listElement] = [room, list];
		if (roomElement === undefined || listElement === undefined) return;
		fold(roomElement, listElement);
		const observer = new ResizeObserver(() => fold(roomElement, listElement));
		observer.observe(roomElement);
		return () => observer.disconnect();
	});

	const levelWatch = new LevelWatch();
	// The gems that come lit up once the level has changed.
	$effect(() => {
		const hasMoved = levelWatch.hasMovedTo(level);
		untrack(() => {
			if (!hasMoved || list === undefined) return;
			for (const gem of list.querySelectorAll('.is-new')) {
				const glow = `drop-shadow(0 0 3px ${tokenAt(gem, '--accent')})`;
				flash(gem, { transform: 'scale(1.6)', filter: `brightness(0) invert(1) ${glow}` });
			}
		});
	});
</script>

{#snippet noteMarkOf(gem: GemOfRow)}
	{#if gem.note !== undefined}
		{@const note = gem.note}
		<NoteMark
			onpointerenter={(event) => openNoteCard(event, gem, note)}
			onpointerleave={() => rowCard.closeSoon()}
		/>
	{/if}
{/snippet}

<div class="room" bind:this={room} style:--row-height="{MORE_SKILLS_LINE_PIXELS}px">
	<h2 class="title">
		<button type="button" class="link" onclick={() => shownTab.show('skills')}>
			<span class="link-words">{t('tab-skills')}</span>
		</button>
	</h2>
	<ul class="skills" bind:this={list}>
		{#each rows as row, index (index)}
			{@const skillId = row.skill.id}
			{@const isFolded = index >= shownCount}
			<li class={['skill', isFolded && 'is-folded']}>
				<span
					class={['skill-gem', row.skill.isNew && 'is-new', isLit(skillId, skillId) && 'is-lit']}
					role="presentation"
					onpointerenter={(event) => openSkillCard(event, row.skill, 'skill')}
					onpointerleave={() => rowCard.closeSoon()}
				>
					<GemMark gem={row.skill.gem} />
				</span>
				<span
					class="name"
					role="presentation"
					onpointerenter={(event) => openSkillCard(event, row.skill, 'skill')}
					onpointerleave={() => rowCard.closeSoon()}>{row.skill.name}</span
				>
				{@render noteMarkOf(row.skill)}
				<span class="supports">
					{#each row.supports as support, supportIndex (supportIndex)}
						<span
							class={[
								'support-gem',
								support.isNew && 'is-new',
								isLit(support.id, skillId) && 'is-lit'
							]}
							role="img"
							aria-label={support.name}
							onpointerenter={(event) => openSupportCard(event, support)}
							onpointerleave={() => rowCard.closeSoon()}
						>
							<GemMark gem={support.gem} />
						</span>
					{/each}
				</span>
			</li>
			{#each row.triggered as triggered, triggeredIndex (triggeredIndex)}
				<li class={['skill', 'is-triggered', isFolded && 'is-folded']} data-triggered>
					<span class="hook" aria-hidden="true">↳</span>
					<span
						class={[
							'skill-gem',
							triggered.isNew && 'is-new',
							isLit(triggered.id, skillId) && 'is-lit'
						]}
						role="presentation"
						onpointerenter={(event) => openSkillCard(event, triggered, 'support')}
						onpointerleave={() => rowCard.closeSoon()}
					>
						<GemMark gem={triggered.gem} />
					</span>
					<span
						class="name"
						role="presentation"
						onpointerenter={(event) => openSkillCard(event, triggered, 'support')}
						onpointerleave={() => rowCard.closeSoon()}>{triggered.name}</span
					>
					{@render noteMarkOf(triggered)}
				</li>
			{/each}
		{/each}
	</ul>
	{#if foldedCount > 0}
		<p class="more-skills" style:top="{moreTop}px">
			<button type="button" class="more" onclick={() => shownTab.show('skills')}>
				{t('side-more-skills', { count: foldedCount })}
			</button>
		</p>
	{/if}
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
	.room {
		position: relative;
		height: 100%;
		overflow: hidden;
	}

	.title {
		margin: 16px 0 8px 4px;
		font-family: var(--font-title);
		font-size: 15px;
		font-weight: var(--title-weight);
		letter-spacing: var(--title-spacing);
		text-transform: var(--title-transform);
	}

	/* A link of the column to a tab of the build (the owner, 2026-11-20): in the colour of its
	   words, the accent and a line swept under them on hover. */
	.link {
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		letter-spacing: inherit;
		cursor: pointer;
	}

	.link-words {
		position: relative;
	}

	.link-words::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: -3px;
		height: 2px;
		background: currentColor;
		transform: scaleX(0);
		transform-origin: 0;
	}

	.link:hover {
		color: var(--accent);
	}

	.link:hover .link-words::after {
		animation: link-sweep 500ms both;
	}

	@keyframes link-sweep {
		to {
			transform: scaleX(1);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.link:hover .link-words::after {
			animation: none;
			transform: scaleX(1);
		}
	}

	.skills {
		margin: 0;
		padding: 0 0 0 4px;
		list-style: none;
	}

	/* As high as the line of « and N more skills », whose room the fold keeps. */
	.skill {
		display: flex;
		align-items: center;
		min-height: var(--row-height);
		font-size: 13px;
		--gem-mark-margin: 0;
	}

	.skill-gem {
		display: inline-flex;
		margin-right: 8px;
		/* A quarter of a pixel down against its name (the owner, 2026-11-20, on their screen), to
		   tune again at every zoom (docs/backlog.md). */
		--gem-mark-top: 0.25px;
	}

	.name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		cursor: default;
	}

	.supports {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		margin-left: auto;
		padding-left: 8px;
	}

	/* The gem of the line of « New at N » under the pointer, grown and lit in its row. */
	:is(.skill-gem, .support-gem) {
		transition:
			transform 120ms ease-out,
			filter 120ms ease-out;
	}

	.is-lit {
		transform: scale(1.5);
		filter: drop-shadow(0 0 3px var(--accent)) brightness(1.3);
	}

	@media (prefers-reduced-motion: reduce) {
		:is(.skill-gem, .support-gem) {
			transition: none;
		}
	}

	/* The sticky note of a support the game data don't know: 10 pixels, 2 up against the marks
	   beside it (tuned by the owner on their screen, 2026-11-20). */
	.support-gem {
		display: inline-flex;
		--unknown-mark-size: 10px;
		--unknown-mark-margin: 0;
		--unknown-mark-top: -2px;
		--unknown-mark-font-size: 8px;
	}

	.is-folded {
		visibility: hidden;
	}

	/* Under the last skill shown, its words from the left of the names of the rows. */
	.more-skills {
		position: absolute;
		min-height: var(--row-height);
		left: 0;
		right: 0;
		display: flex;
		align-items: center;
		margin: 0;
	}

	.more {
		margin: 0 0 0 18px;
		padding: 0;
		border: 0;
		background: none;
		color: var(--accent);
		font: inherit;
		font-size: 12px;
		font-weight: 600;
		cursor: pointer;
	}

	.more:hover {
		color: var(--text);
	}

	/* The skill a spirit gem triggers, indented under it. */
	.skill.is-triggered {
		padding-left: 4px;
		font-size: 12.5px;
	}

	.hook {
		margin-right: 5px;
		color: var(--weak);
		font-size: 12px;
	}
</style>
