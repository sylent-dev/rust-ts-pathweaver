<!-- The window of « N changes » (specs.md, Window layout; js/level-changes.js of the mock-up), 3
     pixels under the level band from the left edge of the column of the arrows, 440 pixels wide,
     in the darker shade of the bands: « N changes at N » in small capitals, then a line a change,
     its sign in the colour of the change, its category in small capitals, its name cut to fit
     after the mark of its gem for a skill or a support (ChangeSign, ChangeName), the mark of the
     notes of its gem after it, whose card lies just right of the window, opaque (NoteCard.svelte),
     what it hangs on at the right, where it leads in its place on hover: a line shows the tab of
     its change, and closes the window, which would hide it. It pops open once, then its lines are replaced at once as the
     level moves under it; at a level where nothing changes it stays open, unseen, until the next
     one that does. It scrolls past 460 pixels. It draws the first 200 lines of a level, the core
     counting the others, « and N more changes » under them. -->
<script lang="ts">
	import { CardOnHover } from '#lib/cards/card-on-hover.svelte.ts';
	import { besideChangesWindow } from '#lib/cards/card-placement.ts';
	import PinnedCard from '#lib/cards/PinnedCard.svelte';
	import type { ReadBuild } from '#lib/core.ts';
	import { t } from '#lib/i18n.ts';
	import { type BuildTab, shownTab } from '#lib/page/build-tab.svelte.ts';
	import { pageGameData } from '#lib/page/game-data.svelte.ts';
	import NoteCard from '#lib/notes/NoteCard.svelte';
	import type { NoteOnHover } from '#lib/notes/note-on-hover.ts';
	import { popup } from '#lib/page/popup.svelte.ts';
	import { type ChangeLine, changeLines, gemNameIn } from './change-lines.ts';
	import ChangeName from './ChangeName.svelte';
	import ChangeSign from './ChangeSign.svelte';

	interface Props {
		build: Pick<ReadBuild, 'kept'>;
		/** The level shown. */
		level: number;
	}

	let { build, level }: Props = $props();

	pageGameData.load().catch(() => undefined);

	const gemName = $derived(gemNameIn(pageGameData.state));
	// Apart from the lines, so that the game data, once there, name the gems without asking the
	// core again.
	const shown = $derived(build.kept.changesAt(level));
	const lines = $derived(changeLines(shown.changes, gemName));

	let changesWindow = $state<HTMLElement>();
	const noteCard = new CardOnHover<NoteOnHover>();
	noteCard.closeWhenChanged(() => lines);

	/** Opens the card of the notes of a line just right of the window, centred on their mark. */
	function openNoteCard(event: PointerEvent, line: ChangeLine): void {
		const mark = event.currentTarget;
		if (
			line.authorNotes === undefined ||
			!(mark instanceof Element) ||
			changesWindow === undefined
		) {
			return;
		}
		const markBox = mark.getBoundingClientRect();
		const windowBox = changesWindow.getBoundingClientRect();
		noteCard.open({
			carrierName: line.name,
			place: line.authorNotes.place,
			notes: line.authorNotes.notes,
			moreNotes: line.authorNotes.more,
			over: 'rows',
			position: (card, window) => besideChangesWindow(windowBox, markBox, card, window)
		});
	}

	/**
	 * Shows the tab of a change and closes the window; the tree stays on the Overview, which shows
	 * it already.
	 */
	function show(tab: BuildTab): void {
		if (!(tab === 'tree' && shownTab.current === 'overview')) {
			shownTab.show(tab);
		}
		popup.close();
	}
</script>

<div
	class={['window', lines.length === 0 && 'is-empty']}
	role="dialog"
	aria-labelledby="level-changes-title"
	bind:this={changesWindow}
>
	<p id="level-changes-title" class="title caption">
		{t('changes-title', { count: lines.length + shown.more, level })}
	</p>
	<ul class="lines">
		{#each lines as line, index (index)}
			<li>
				<button type="button" class={['line', `is-${line.sign}`]} onclick={() => show(line.tab)}>
					<ChangeSign
						{line}
						onnoteenter={(event) => openNoteCard(event, line)}
						onnoteleave={() => noteCard.closeSoon()}
					/>
					<span class="category">{t(`changes-${line.category}`)}</span>
					<ChangeName
						{line}
						onnoteenter={(event) => openNoteCard(event, line)}
						onnoteleave={() => noteCard.closeSoon()}
					/>
					<!-- Where it leads first, never empty, gives the cell its baseline, which the empty
					     detail of passives taken doesn't. -->
					<span class="right">
						<span class="leads" aria-hidden="true">{t(`tab-${line.tab}`)}</span>
						<span class="detail"><bdi>{line.detail}</bdi></span>
					</span>
				</button>
			</li>
		{/each}
	</ul>
	{#if shown.more > 0}
		<p class="more">{t('changes-more', { count: shown.more })}</p>
	{/if}
</div>
<PinnedCard card={noteCard}>
	{#snippet children(note)}
		<NoteCard card={note} />
	{/snippet}
</PinnedCard>

<style>
	/* Its corners a little round, a light shadow under it, over what is under the band. */
	.window {
		position: absolute;
		z-index: 5;
		top: calc(100% + var(--popover-gap));
		left: 124px;
		width: 440px;
		max-height: 460px;
		overflow-y: auto;
		padding: 10px 0 12px;
		border-radius: var(--popover-radius);
		background: var(--band-image), var(--shade-deep);
		color: var(--on-band);
		box-shadow: var(--popover-shadow);
		font-size: 12px;
		transform-origin: top left;
		--change-weak: var(--on-band-weak);
		animation: reveal-pop 280ms var(--ease-overshoot) both;
	}

	@media (prefers-reduced-motion: reduce) {
		.window {
			animation: none;
		}
	}

	/* Unseen, which keeps it open without popping it again, and lets a click through. */
	.window.is-empty {
		visibility: hidden;
	}

	.title {
		margin: 2px 16px 6px;
	}

	/* Not a link: under the lines, from the left of their categories (16 + 12 + 8 pixels). */
	.more {
		margin: 4px 16px 0 36px;
		color: var(--on-band-weak);
	}

	.lines {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* The whole line a link, a shade lighter on hover. */
	.line {
		display: flex;
		align-items: baseline;
		gap: 8px;
		width: 100%;
		padding: 2px 16px;
		border: none;
		background: none;
		color: inherit;
		font: inherit;
		line-height: 1.4;
		text-align: left;
		cursor: pointer;
		transition: background 0.15s;
	}

	.line:is(:hover, :focus-visible) {
		background: color-mix(in srgb, var(--on-band) 8%, transparent);
	}

	.category {
		flex: none;
		width: 50px;
	}

	/* What it hangs on and where it leads share one cell, as wide as the wider of the two, so that
	   the hover only swaps them and nothing beside them moves. */
	.right {
		flex: 0 1 auto;
		min-width: 0;
		margin-left: auto;
		display: grid;
		grid-template-columns: minmax(0, max-content);
		justify-items: end;
		font-size: 11px;
		white-space: nowrap;
	}

	.right > * {
		grid-area: 1 / 1;
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.detail {
		color: var(--on-band-weak);
	}

	.leads {
		visibility: hidden;
		font-weight: 600;
		color: var(--accent);
	}

	.line:is(:hover, :focus-visible) .detail {
		visibility: hidden;
	}

	.line:is(:hover, :focus-visible) .leads {
		visibility: visible;
	}

	/* A thin line in the accent, square ends, on no track: the accent, since it can be dragged.
	   Chromium and Safari draw ::-webkit-scrollbar; Firefox only takes a thin width and colours. */
	.window::-webkit-scrollbar {
		width: 4px;
		height: 4px;
	}

	.window::-webkit-scrollbar-track {
		background: transparent;
	}

	.window::-webkit-scrollbar-thumb {
		border-radius: 0;
		background: var(--accent);
	}

	.window::-webkit-scrollbar-button {
		display: none;
	}

	@supports not selector(::-webkit-scrollbar) {
		.window {
			scrollbar-width: thin;
			scrollbar-color: var(--accent) transparent;
		}
	}
</style>
