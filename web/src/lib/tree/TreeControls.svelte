<!-- The bar under the passive tree (specs.md, Window layout, the tree; js/tree-controls.js of the
     mock-up, T14 · Ghost): without a border, a band of 36 pixels across the bottom of the tree, in
     the shade of the right column at 90 %, the tree faint under it, its graph paper behind it (the
     owner, 2026-12-08), its height given to the canvas (TreePanel.svelte), which fits the build
     above it; Set I and Set II on its left, the set shown in its colour, the same set as the
     inventory's (weapon-set.svelte.ts), the points spent at the level in its middle, whatever the
     width of its ends, and on its right Stats, which opens the panel of the stats of the passives
     (stats-panel.svelte.ts) and is shown pressed while it is open, then − + and the button that
     fits the build again, buttons without a box.
     Only its buttons catch the pointer: the tree under the band is dragged and zoomed too. -->
<script lang="ts" module>
	/**
	 * The height of the bar (specs.md, Window layout, the tree), which the view fitted leaves clear
	 * under the build.
	 */
	export const BOTTOM_BAR_PIXELS = 36;
</script>

<script lang="ts">
	import type { PointsSpent } from '#lib/core.ts';
	import { t } from '#lib/i18n.ts';
	import Icon from '#lib/icons/Icon.svelte';
	import { statsPanel } from '#lib/page/stats-panel.svelte.ts';
	import { shownWeaponSet, WEAPON_SETS } from '#lib/page/weapon-set.svelte.ts';

	interface Props {
		/** The points the build has spent at the level. */
		pointsSpent: PointsSpent;
		onzoomout: () => void;
		onzoomin: () => void;
		onfit: () => void;
	}

	let { pointsSpent, onzoomout, onzoomin, onfit }: Props = $props();
</script>

<div class="bottom-bar graph-paper" style:height="{BOTTOM_BAR_PIXELS}px">
	<span class="buttons" role="group" aria-label={t('weapon-set')}>
		{#each WEAPON_SETS as weaponSet (weaponSet)}
			{@const isShown = shownWeaponSet.current === weaponSet}
			<button
				type="button"
				class={['weapon-set', `weapon-set-${weaponSet}`, isShown && 'weapon-set-shown']}
				aria-pressed={isShown}
				onclick={() => shownWeaponSet.show(weaponSet)}
			>
				{t('weapon-set-name', { set: weaponSet })}
			</button>
		{/each}
	</span>
	<span class="points-spent">{t('tree-points-spent', { ...pointsSpent })}</span>
	<span class="buttons zoom">
		<button
			type="button"
			class="stats"
			aria-pressed={statsPanel.isOpen}
			onclick={() => statsPanel.toggle()}
		>
			<Icon name="list" size={14} />{t('passive-stats-button')}
		</button>
		<button type="button" aria-label={t('tree-zoom-out')} onclick={onzoomout}>
			<Icon name="minus" size={14} />
		</button>
		<button type="button" aria-label={t('tree-zoom-in')} onclick={onzoomin}>
			<Icon name="plus" size={14} />
		</button>
		<button type="button" aria-label={t('tree-fit')} onclick={onfit}>
			<Icon name="fit" size={14} />
		</button>
	</span>
</div>

<style>
	.bottom-bar {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		display: flex;
		align-items: center;
		justify-content: space-between;
		box-sizing: border-box;
		padding: 0 12px;
		font-size: var(--size-body);
		background: color-mix(in srgb, var(--side-column) 90%, transparent);
		pointer-events: none;
	}

	/* In the middle of the bar, whatever the width of its ends (the owner, 2026-11-19). */
	.points-spent {
		position: absolute;
		left: 50%;
		transform: translateX(-50%);
		white-space: nowrap;
		font-family: var(--font-number);
		font-size: var(--size-note);
		font-variant-numeric: tabular-nums;
		color: var(--weak);
	}

	.buttons {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		pointer-events: auto;
	}

	/* Without a box; on hover a transparent tile behind it, its corners rounded by 2 pixels (the
	   owner, 2026-11-19). */
	button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 28px;
		height: 26px;
		padding: 0;
		border: none;
		border-radius: 2px;
		background: none;
		color: var(--weak);
		font: inherit;
		cursor: pointer;
	}

	/* The set shown in its colour (--set, base.css), without a line under it nor a fill, also on
	   hover (the owner, 2026-11-19); its colour moves with the switch, at once when the system asks
	   for less motion. */
	.weapon-set {
		padding: 0 8px;
		transition: color 120ms ease-out;
	}

	.weapon-set.weapon-set-shown {
		color: var(--set);
	}

	@media (prefers-reduced-motion: reduce) {
		.weapon-set {
			transition: none;
		}
	}

	button:hover {
		color: var(--text);
		background: var(--hover-tile);
	}

	/* Its icon before its word; pressed while the panel is open, as on hover. */
	.stats {
		gap: 6px;
		padding: 0 8px;
	}

	.stats[aria-pressed='true'] {
		color: var(--text);
		background: var(--hover-tile);
	}
</style>
