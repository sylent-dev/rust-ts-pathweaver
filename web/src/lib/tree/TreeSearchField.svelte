<!-- The field of the search in the tree (specs.md, Passive tree: the search; js/tree-search.js of
     the mock-up, searchField): over the top left of the tree, on the shade of its bar, a loupe, the
     text searched by the page (tree-search.svelte.ts), how many passives it finds in the build
     and in the tree, « None found » in italics, and once a text is typed the cross that empties
     it; Esc empties it too, the focus staying in the field. -->
<script lang="ts">
	import { t } from '#lib/i18n.ts';
	import Icon from '#lib/icons/Icon.svelte';
	import { treeSearch } from '#lib/page/tree-search.svelte.ts';
	import type { FoundCounts } from './passive-search.ts';

	interface Props {
		/** How many passives the text typed finds; none while it searches nothing. */
		counts: FoundCounts | undefined;
	}

	let { counts }: Props = $props();

	let input = $state<HTMLInputElement>();

	/** Empties the field, the focus left in it. */
	function clear(): void {
		treeSearch.search('');
		input?.focus();
	}

	/** Esc empties the field; the page also closes a window open over it (page-keys.ts). */
	function emptyOnEscape(event: KeyboardEvent): void {
		if (event.key === 'Escape') {
			event.preventDefault();
			treeSearch.search('');
		}
	}
</script>

<!-- A label holds no other control than its own: the count and the cross sit beside it. -->
<div class="field">
	<label class="typed">
		<Icon name="loupe" size={14} />
		<input
			type="search"
			bind:this={input}
			value={treeSearch.typed}
			oninput={(event) => treeSearch.search(event.currentTarget.value)}
			onkeydown={emptyOnEscape}
			placeholder={t('tree-search-placeholder')}
			aria-label={t('tree-search-label')}
			autocomplete="off"
			spellcheck="false"
		/>
	</label>
	{#if counts !== undefined}
		<output class={['count', counts.inTheTree === 0 && 'is-none']}>
			{counts.inTheTree === 0 ? t('tree-search-none') : t('tree-search-count', { ...counts })}
		</output>
		<button type="button" class="clear" aria-label={t('tree-search-clear')} onclick={clear}>
			<Icon name="close" size={12} />
		</button>
	{/if}
</div>

<style>
	/* Over the top left of the tree, the tree under it still dragged around it. */
	.field {
		position: absolute;
		top: 10px;
		left: 10px;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		height: 30px;
		box-sizing: border-box;
		padding: 0 8px 0 10px;
		border-radius: 2px;
		background: color-mix(in srgb, var(--side-column) 90%, transparent);
		color: var(--weak);
		font-size: var(--size-body);
	}

	/* The loupe and the text: a click on the loupe reaches the text. */
	.typed {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		cursor: text;
	}

	.field:focus-within {
		color: var(--text);
		outline: var(--focus-ring);
		outline-offset: -1px;
	}

	input {
		width: 170px;
		min-width: 0;
		padding: 0;
		border: none;
		background: none;
		color: var(--text);
		font: inherit;
		outline: none;
	}

	input::placeholder {
		color: var(--weak);
	}

	/* The cross of the field is its own, shown once a text is typed. */
	input::-webkit-search-cancel-button {
		display: none;
	}

	.count {
		color: var(--weak);
		font-family: var(--font-number);
		font-size: var(--size-note);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.count.is-none {
		font-style: italic;
	}

	/* Without a box; on hover a transparent tile behind it, as the buttons of the bar. */
	.clear {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 18px;
		height: 18px;
		padding: 0;
		border: none;
		border-radius: 2px;
		background: none;
		color: var(--weak);
		cursor: pointer;
	}

	.clear:hover {
		color: var(--text);
		background: var(--hover-tile);
	}
</style>
