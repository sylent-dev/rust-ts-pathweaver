<!-- The switch of the weapon set (specs.md, Window layout: the drawing; 2k2b of the mock-up, N2 of
     twelve variants): a box in two halves, Set I and Set II, 24 pixels high, edged by the line of
     the slots; the set shown filled with its colour at 20 % and its words in that colour, the
     other in the weak grey, lighter on hover. Its colour fades in once, in 0.25 second, when the
     set changes, at once when the system asks for less motion. The same in the drawer of the
     Overview and the Inventory tab, which share the set shown.

     Its custom property, which its place sets:
     - --sets-inset: how far it stands from the right edge of its place, 0 (6px in the column, as
       far from its edge as the « I » of « Inventory » from the other). -->
<script lang="ts">
	import { t } from '#lib/i18n.ts';
	import { shownWeaponSet } from '#lib/page/weapon-set.svelte.ts';
	import { WEAPON_SETS } from './inventory-layout.ts';

	/** Whether the set has changed since it was drawn: its colour fades in from then on. */
	let hasChanged = $state(false);
</script>

<span class={['sets', hasChanged && 'has-changed']} role="group" aria-label={t('weapon-set')}>
	{#each WEAPON_SETS as weaponSet (weaponSet)}
		<button
			type="button"
			class="set-{weaponSet}"
			aria-pressed={shownWeaponSet.current === weaponSet}
			onclick={() => {
				hasChanged ||= shownWeaponSet.current !== weaponSet;
				shownWeaponSet.show(weaponSet);
			}}
		>
			{t('weapon-set-name', { set: weaponSet })}
		</button>
	{/each}
</span>

<style>
	.sets {
		display: inline-flex;
		margin-right: var(--sets-inset, 0);
		box-shadow: inset 0 0 0 1px var(--slot-line);
	}

	button {
		height: 24px;
		padding: 0 11px;
		border: none;
		border-radius: 0;
		background: none;
		color: var(--weak);
		font: inherit;
		font-size: 12px;
		cursor: pointer;
	}

	.set-1 {
		--set: var(--tree-set-1);
	}

	.set-2 {
		--set: var(--tree-set-2);
	}

	button:hover {
		color: var(--text);
		background: var(--hover-tile);
	}

	button[aria-pressed='true'] {
		color: var(--set);
		background: color-mix(in srgb, var(--set) 20%, transparent);
	}

	.has-changed button[aria-pressed='true'] {
		animation: set-fade 250ms ease-out;
	}

	@keyframes set-fade {
		from {
			background: transparent;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.has-changed button[aria-pressed='true'] {
			animation: none;
		}
	}
</style>
