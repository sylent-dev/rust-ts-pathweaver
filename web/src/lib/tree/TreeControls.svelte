<!-- The controls over the passive tree (specs.md, Window layout, the tree; js/tree-controls.js
     of the mock-up, T14 · Ghost): the bottom bar, without a border, on a gradient of the dark shade
     clear upward, with − + and the frame that fits the build again on its right, buttons without a
     box. Only the controls catch the pointer: the tree under the gradient is dragged and zoomed
     too. The sets, the counts and the legend come with the build (5c). -->
<script lang="ts">
	import { t } from '#lib/i18n.ts';
	import Icon from '#lib/icons/Icon.svelte';

	interface Props {
		onzoomout: () => void;
		onzoomin: () => void;
		onfit: () => void;
	}

	let { onzoomout, onzoomin, onfit }: Props = $props();
</script>

<div class="bottom-bar">
	<span class="zoom">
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
		justify-content: flex-end;
		padding: 28px 12px 8px;
		background: linear-gradient(
			to top,
			color-mix(in srgb, var(--shade-deep) 94%, transparent) 0%,
			color-mix(in srgb, var(--shade-deep) 70%, transparent) 45%,
			transparent 100%
		);
		pointer-events: none;
	}

	.zoom {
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
		width: 28px;
		height: 26px;
		padding: 0;
		border: none;
		border-radius: 2px;
		background: none;
		color: var(--weak);
		cursor: pointer;
	}

	button:hover {
		color: var(--text);
		background: var(--hover-tile);
	}
</style>
