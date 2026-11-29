<!-- « New at N », at the top of the right column of the Overview (specs.md, Window layout;
     js/side-new.js of the mock-up, 2j): a title in the accent, « Nothing new at N » in the weak
     grey at a level where nothing changes; under it the first six lines of the window of
     « N changes », each its sign, its name and what it hangs on, without its category, which the
     mark of a gem, « passives » and the slot at the right already say; not links, the Overview
     showing already what they say; then « and N more changes » in the accent, which opens the
     window. The mark of the notes of a gem after its name, their card left of the column, centred
     on the mark (NoteCard.svelte). When the level changes to one where something is new, its
     title lights up to white and back to the accent in 400 ms (flash.ts); the pointer on the line
     of a gem that comes lights that gem in its row. -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { CardOnHover } from '#lib/cards/card-on-hover.svelte.ts';
	import { besideColumn } from '#lib/cards/card-placement.ts';
	import PinnedCard from '#lib/cards/PinnedCard.svelte';
	import type { ReadBuild } from '#lib/core.ts';
	import { t } from '#lib/i18n.ts';
	import {
		type ChangeLine,
		changeLines,
		type GemOfLine,
		gemNameIn
	} from '#lib/level/change-lines.ts';
	import ChangeName from '#lib/level/ChangeName.svelte';
	import ChangeSign from '#lib/level/ChangeSign.svelte';
	import NoteCard from '#lib/notes/NoteCard.svelte';
	import type { NoteOnHover } from '#lib/notes/note-on-hover.ts';
	import { pageGameData } from '#lib/page/game-data.svelte.ts';
	import { popup, popupArea } from '#lib/page/popup.svelte.ts';
	import { flash, LevelWatch, tokenAt } from './flash.ts';

	interface Props {
		build: Pick<ReadBuild, 'kept'>;
		/** The level shown. */
		level: number;
		/** Lights the gem of a line in its row, or none. */
		light: (gem: GemOfLine | undefined) => void;
		/** The right column, whose left edge the card of a note lies beside. */
		column: HTMLElement | undefined;
	}

	let { build, level, light, column }: Props = $props();

	/** The lines it draws at most, the others in the window (the owner, 2026-11-20). */
	const LINES_SHOWN = 6;

	pageGameData.load().catch(() => undefined);

	const gemName = $derived(gemNameIn(pageGameData.state));
	// Apart from the lines, so that the game data, once there, name the gems without asking the
	// core again.
	const shown = $derived(build.kept.changesAt(level));
	const lines = $derived(changeLines(shown.changes.slice(0, LINES_SHOWN), gemName));
	const changeCount = $derived(shown.changes.length + shown.more);

	const noteCard = new CardOnHover<NoteOnHover>();
	noteCard.closeWhenChanged(() => lines);

	/** Opens the card of the notes of a line just left of the column, centred on their mark. */
	function openNoteCard(event: PointerEvent, line: ChangeLine): void {
		const mark = event.currentTarget;
		if (line.authorNotes === undefined || !(mark instanceof Element) || column === undefined)
			return;
		const markBox = mark.getBoundingClientRect();
		const columnBox = column.getBoundingClientRect();
		noteCard.open({
			carrierName: line.name,
			place: line.authorNotes.place,
			notes: line.authorNotes.notes,
			moreNotes: line.authorNotes.more,
			over: 'tree',
			position: (card, window) => besideColumn(columnBox, markBox, card, window)
		});
	}

	let title = $state<HTMLElement>();
	const levelWatch = new LevelWatch();
	// The title lit up once the level has changed to one where something is new.
	$effect(() => {
		const hasMoved = levelWatch.hasMovedTo(level);
		untrack(() => {
			if (hasMoved && changeCount > 0 && title !== undefined) {
				const glow = `color-mix(in srgb, ${tokenAt(title, '--accent')} 80%, transparent)`;
				flash(title, { color: tokenAt(title, '--highlight'), textShadow: `0 0 10px ${glow}` });
			}
		});
	});
</script>

{#if changeCount === 0}
	<h2 class="title is-empty">{t('new-at-nothing', { level })}</h2>
{:else}
	<h2 class="title" bind:this={title}>{t('new-at-title', { level })}</h2>
	<ul class="lines">
		{#each lines as line, index (index)}
			{@const litGem = line.sign === 'added' ? line.gem : undefined}
			<li
				class="line"
				onpointerenter={litGem && (() => light(litGem))}
				onpointerleave={litGem && (() => light(undefined))}
			>
				<ChangeSign
					{line}
					onnoteenter={(event) => openNoteCard(event, line)}
					onnoteleave={() => noteCard.closeSoon()}
				/>
				<ChangeName
					{line}
					onnoteenter={(event) => openNoteCard(event, line)}
					onnoteleave={() => noteCard.closeSoon()}
				/>
				<span class="detail"><bdi>{line.detail}</bdi></span>
			</li>
		{/each}
	</ul>
	{#if changeCount > LINES_SHOWN}
		<button
			type="button"
			class="more"
			{...popupArea('level-changes')}
			onclick={() => popup.open('level-changes')}
		>
			{t('changes-more', { count: changeCount - LINES_SHOWN })}
		</button>
	{/if}
{/if}
<PinnedCard card={noteCard}>
	{#snippet children(note)}
		<NoteCard card={note} />
	{/snippet}
</PinnedCard>

<style>
	.title {
		margin: 0 0 8px 4px;
		font-family: var(--font-title);
		font-size: 15px;
		font-weight: var(--title-weight);
		letter-spacing: var(--title-spacing);
		text-transform: var(--title-transform);
		color: var(--accent);
	}

	.title.is-empty {
		color: var(--weak);
	}

	.lines {
		margin: 0 -10px 0 -6px;
		padding: 0;
		list-style: none;
		font-size: 12px;
	}

	.line {
		display: flex;
		align-items: baseline;
		gap: 8px;
		padding: 1px 10px;
		line-height: 1.4;
		cursor: default;
	}

	.detail {
		flex: 0 1 auto;
		min-width: 0;
		margin-left: auto;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 11px;
		color: var(--weak);
	}

	.more {
		display: block;
		margin: 4px 0 0 14px;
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
</style>
