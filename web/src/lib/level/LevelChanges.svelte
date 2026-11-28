<!-- The window of « N changes » (specs.md, Window layout; js/level-changes.js of the mock-up), 3
     pixels under the level band from the left edge of the column of the arrows, 440 pixels wide,
     in the darker shade of the bands: « N changes at N » in small capitals, then a line a change,
     its sign in the colour of the change, its category in small capitals, its name cut to fit,
     what it hangs on at the right, where it leads in its place on hover: a line shows the tab of
     its change, and closes the window, which would hide it. It pops open once, then its lines are replaced at once as the
     level moves under it; at a level where nothing changes it stays open, unseen, until the next
     one that does. It scrolls past 460 pixels. It draws the first 200 lines of a level, the core
     counting the others, « and N more changes » under them. -->
<script lang="ts">
	import type { ReadBuild } from '#lib/core.ts';
	import Icon from '#lib/icons/Icon.svelte';
	import { t } from '#lib/i18n.ts';
	import { type BuildTab, shownTab } from '#lib/page/build-tab.svelte.ts';
	import { pageGameData } from '#lib/page/game-data.svelte.ts';
	import { popup } from '#lib/page/popup.svelte.ts';
	import { type ChangeSign, changeLines, type GemName } from './change-lines.ts';

	interface Props {
		build: Pick<ReadBuild, 'kept'>;
		/** The level shown. */
		level: number;
	}

	let { build, level }: Props = $props();

	pageGameData.load().catch(() => undefined);

	/** The name of a gem, its id until the game data are there, or when they don't know it. */
	const gemName: GemName = $derived.by(() => {
		const state = pageGameData.state;
		return (id) => (state.kind === 'loaded' ? (state.gameData.gem(id)?.name ?? id) : id);
	});
	// Apart from the lines, so that the game data, once there, name the gems without asking the
	// core again.
	const shown = $derived(build.kept.changesAt(level));
	const lines = $derived(changeLines(shown.changes, gemName));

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

	/** The sign of a change but a note set again, whose sign is the mark of a note. */
	const SIGNS = { added: '+', replaced: '⇄', gone: '−' } satisfies Record<
		Exclude<ChangeSign, 'note'>,
		string
	>;
</script>

<div
	class={['window', lines.length === 0 && 'is-empty']}
	role="dialog"
	aria-labelledby="level-changes-title"
>
	<p id="level-changes-title" class="title caption">
		{t('changes-title', { count: lines.length + shown.more, level })}
	</p>
	<ul class="lines">
		{#each lines as line, index (index)}
			<li>
				<button type="button" class={['line', `is-${line.sign}`]} onclick={() => show(line.tab)}>
					<span class="sign">
						{#if line.sign === 'note'}
							<Icon name="note" size={12} />
						{:else}
							{SIGNS[line.sign]}
						{/if}
					</span>
					<span class="category">{t(`changes-${line.category}`)}</span>
					<span class="name">
						<b><bdi>{line.name}</bdi></b>
						{#if line.nameEnd !== undefined}{line.nameEnd}{/if}
						{#if line.isUnique === true}<span class="tag">{t('changes-unique')}</span>{/if}
					</span>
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

	/* In the colour of the change, in semi-bold so that its colour shows: green what comes, yellow
	   orange what is replaced, red what goes. */
	.sign {
		flex: none;
		width: 12px;
		text-align: center;
		font-weight: 600;
		color: var(--on-band-weak);
	}

	.is-added > .sign {
		color: var(--change-added);
	}

	.is-replaced > .sign {
		color: var(--change-swapped);
	}

	.is-gone > .sign {
		color: var(--change-gone);
	}

	/* The mark of a note, 2 pixels under the baseline. */
	.sign :global(svg) {
		vertical-align: -2px;
	}

	.category {
		flex: none;
		width: 50px;
	}

	.name {
		min-width: 0;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	b {
		font-weight: 600;
	}

	.is-gone > .name {
		color: var(--on-band-weak);
	}

	.tag {
		margin-left: 4px;
		font-size: 11px;
		color: var(--on-band-weak);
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
