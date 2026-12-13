<!-- The panel of the stats of the passives (specs.md, Passive tree: the stats, and Window layout,
     the tree; js/passive-stats.js of the mock-up, statsPanel; 10b, the owner, 2026-12-13): over
     the right of the tree, above its bar, from its top, 300 pixels wide, in the shade of the right
     column at 95 % with the shadow of the cards. « Passive stats » and its cross, then the level,
     the weapon set in its colour and what the sum leaves out; the lines of the passives taken,
     those new or changed since the level before first, their numbers in the accent, scrolled
     inside the panel; in italics, when it has none, why. Opened by Stats in the bar of the tree
     (stats-panel.svelte.ts), closed by its cross. -->
<script lang="ts">
	import { t } from '#lib/i18n.ts';
	import Icon from '#lib/icons/Icon.svelte';
	import { statsPanel } from '#lib/page/stats-panel.svelte.ts';
	import type { WeaponSet } from '#lib/page/weapon-set.svelte.ts';
	import { changedFirst, type StatLine, type StatsAtLevel } from './passive-stats.ts';
	import { BOTTOM_BAR_PIXELS } from './TreeControls.svelte';

	interface Props {
		/** The stats of the passives at the level, in the weapon set shown. */
		stats: StatsAtLevel;
		/** The lines of the level before; none at the lowest level of the build, nothing before. */
		linesBefore: readonly StatLine[] | undefined;
		level: number;
		weaponSet: WeaponSet;
	}

	let { stats, linesBefore, level, weaponSet }: Props = $props();

	const lines = $derived(changedFirst(stats.lines, linesBefore));
</script>

<section
	class="stats-panel"
	style:bottom="{BOTTOM_BAR_PIXELS}px"
	aria-label={t('passive-stats-title')}
>
	<header class="head">
		<h2 class="title title-font">{t('passive-stats-title')}</h2>
		<button
			type="button"
			class="close"
			aria-label={t('passive-stats-close')}
			onclick={() => statsPanel.close()}
		>
			<Icon name="close" size={14} />
		</button>
		<p class="scope">
			{t('passive-stats-level', { level })}{t('cards-separator')}<span
				class={`weapon-set-${weaponSet}`}
			>
				{t('passive-stats-set', { set: weaponSet })}
			</span>{t('cards-separator')}{t('passive-stats-scope')}
		</p>
	</header>
	<div class="scroller">
		{#if lines.length === 0}
			<p class="empty">
				{stats.passiveCount === 0
					? t('passive-stats-no-passive', { level })
					: t('passive-stats-no-stats', { level })}
			</p>
		{:else}
			<ul class="lines">
				{#each lines as line (line.key)}
					<li class={{ 'is-changed': line.isChanged }}>
						{#each line.pieces as piece, at (at)}
							{#if piece.kind === 'number'}
								<span class="number">{piece.text}</span>
							{:else}
								{piece.text}
							{/if}
						{/each}
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</section>

<style>
	/* Over the right of the tree, above its bar, from its top: it takes the pointer, which scrolls
	   its lines rather than zooms the tree. */
	.stats-panel {
		position: absolute;
		top: 0;
		right: 0;
		width: 300px;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		padding: 12px 10px 10px 14px;
		background: color-mix(in srgb, var(--side-column) 95%, transparent);
		box-shadow: var(--popover-shadow);
	}

	.head {
		position: relative;
		padding: 0 0 10px 4px;
	}

	/* The size of the titles of the right column of the Overview. */
	.title {
		margin: 0;
		font-size: 15px;
	}

	/* Without a box, as the buttons of the bar of the tree; on hover a transparent tile behind it. */
	.close {
		position: absolute;
		top: -4px;
		right: 0;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 26px;
		height: 26px;
		padding: 0;
		border: none;
		border-radius: 2px;
		background: none;
		color: var(--weak);
		cursor: pointer;
	}

	.close:hover {
		color: var(--text);
		background: var(--hover-tile);
	}

	.scope {
		margin: 0;
		font-size: var(--size-note);
		color: var(--weak);
	}

	.scope span {
		color: var(--set);
	}

	.scroller {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		scrollbar-width: thin;
		padding-right: 4px;
	}

	/* The words in the weak grey, as the game data give them, a line of two kept on two. */
	.lines {
		display: grid;
		gap: 5px;
		margin: 0;
		padding: 0 0 0 4px;
		list-style: none;
		font-size: var(--size-body);
		line-height: 1.35;
		color: var(--weak);
		white-space: pre-line;
	}

	.number {
		font-weight: 600;
		color: var(--text);
	}

	/* A line new or changed at the level: its numbers in the accent, as what is new on the tree. */
	.is-changed .number {
		color: var(--accent);
	}

	.empty {
		margin: 4px 0 0 4px;
		font-size: var(--size-body);
		font-style: italic;
		color: var(--weak);
	}
</style>
