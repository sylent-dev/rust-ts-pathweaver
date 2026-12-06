<!-- The bar under the passive tree (specs.md, Window layout, the tree; js/tree-controls.js of the
     mock-up, T14 · Ghost): without a border, on a gradient of the dark shade clear upward, Set I and
     Set II on its left, the set shown in its colour, the same set as the inventory's
     (weapon-set.svelte.ts), the points spent at the level in its middle, whatever the width of its
     ends, and − + and the frame that fits the build again on its right, buttons without a box. Only its buttons catch the
     pointer: the tree under the gradient is dragged and zoomed too. -->
<script lang="ts">
	import type { PointsSpent } from '#lib/core.ts';
	import { t } from '#lib/i18n.ts';
	import Icon from '#lib/icons/Icon.svelte';
	import { WEAPON_SETS } from '#lib/inventory/inventory-cells.ts';
	import { shownWeaponSet } from '#lib/page/weapon-set.svelte.ts';

	interface Props {
		/** The points the build has spent at the level. */
		pointsSpent: PointsSpent;
		onzoomout: () => void;
		onzoomin: () => void;
		onfit: () => void;
	}

	let { pointsSpent, onzoomout, onzoomin, onfit }: Props = $props();
</script>

<div class="bottom-bar">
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
		font-size: 13px;
		padding: 28px 12px 8px;
		background: linear-gradient(
			to top,
			color-mix(in srgb, var(--shade-deep) 94%, transparent) 0%,
			color-mix(in srgb, var(--shade-deep) 70%, transparent) 45%,
			transparent 100%
		);
		pointer-events: none;
	}

	/* In the middle of the bar, whatever the width of its ends (the owner, 2026-11-19). */
	.points-spent {
		position: absolute;
		left: 50%;
		transform: translateX(-50%);
		white-space: nowrap;
		font-family: var(--font-number);
		font-size: 12px;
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
		padding: 0 8px;
		border: none;
		border-radius: 2px;
		background: none;
		color: var(--weak);
		font: inherit;
		cursor: pointer;
	}

	.zoom button {
		padding: 0;
	}

	/* The set shown in its colour, without a line under it (the owner, 2026-11-19); its colour
	   moves with the switch, at once when the system asks for less motion. */
	.weapon-set {
		transition: color 120ms ease-out;
	}

	.weapon-set-1.weapon-set-shown {
		color: var(--tree-set-1);
	}

	.weapon-set-2.weapon-set-shown {
		color: var(--tree-set-2);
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
</style>
