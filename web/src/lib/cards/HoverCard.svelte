<!-- The construction of every card on hover (specs.md, Window layout, « The cards on hover »;
     js/hover-card.js and css/hover-card.css of the mock-up, 2k, the owner, 2026-11-20, from the
     card of a skill drawn on docs/wireframes/gem-card.excalidraw), so that the cards of a gem, of a
     note of the author, of a passive and of a slot can't drift apart: 320 pixels wide, three parts,
     without a light nor the graph paper.
     - Its head, 48 pixels high, in the deep shade of the bands: the title, its subtitle right under
       it on one line, cut by an ellipsis and whole in the tooltip of the browser when it is cut;
       the art at the right, a square of 48 pixels, given by the card (the icon of a gem, the sticky
       note of an unknown id), none for a note, a passive or an item.
     - Its body, a step darker: what the card says, given by the card.
     - The notes of the author, in the shade of the head, with their markup, under « From the
       author » after the mark of a note, in the order of the file, a line between two notes (a
       gem that several entries set with different notes), « and N more notes » in the weak grey
       under them past the first hundred, which the core sends.
     A card of a note alone, without a body (the card of a note), is in the darker shade of the
     body whole, its head included (the owner, 2026-11-21), as much room over its title as between
     it and « From the author », 12 pixels; its title names what carries the note, its place first
     in the weak grey (« Spark · Efficiency II »). Over the tree, its parts see-through at 10 %;
     over rows, opaque.
     Its custom property: `--title-colour`, the colour of its title (the colour of the text; the
     gold of a unique on the card of a slot). -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { MarkupText } from '#lib/core.ts';
	import { t } from '#lib/i18n.ts';
	import Icon from '#lib/icons/Icon.svelte';
	import AuthorText from '#lib/markup/AuthorText.svelte';
	import type { CoveredByCard } from './card-on-hover.svelte.ts';

	interface Props {
		title: string;
		/** Where what the title names is, before it in the weak grey; none without one. */
		place?: string | undefined;
		/** On one line under the title, none without one. */
		subtitle?: string | undefined;
		over: CoveredByCard;
		/** The square at the right of the head, none without art. */
		art?: Snippet | undefined;
		/** What the card says, none for a card of a note alone. */
		body?: Snippet | undefined;
		/** The notes of the author, none without one. */
		notes?: readonly MarkupText[];
		/** How many notes come after them, which the core didn't send. */
		moreNotes?: number;
	}

	let { title, place, subtitle, over, art, body, notes = [], moreNotes = 0 }: Props = $props();

	/** Gives a subtitle cut by its ellipsis its whole words as its tooltip, none when it fits. */
	function titleIfCut(element: HTMLElement): void {
		// Read again when the words change.
		void subtitle;
		if (element.scrollWidth > element.clientWidth) {
			element.title = element.textContent;
		} else {
			element.removeAttribute('title');
		}
	}
</script>

<div
	class={[
		'hover-card',
		over === 'tree' && 'is-over-the-tree',
		body === undefined && 'is-note-alone'
	]}
>
	<div class="head">
		<div class="title">
			<strong class="title-words">
				{#if place !== undefined}<span class="place">
						<bdi>{place}</bdi>{t('cards-separator')}
					</span>{/if}<bdi>{title}</bdi>
			</strong>
			{#if subtitle !== undefined && subtitle !== ''}
				<div class="subtitle" {@attach titleIfCut}>{subtitle}</div>
			{/if}
		</div>
		{#if art !== undefined}
			<span class="art">{@render art()}</span>
		{/if}
	</div>
	{#if body !== undefined}
		<div class="body">{@render body()}</div>
	{/if}
	{#if notes.length > 0}
		<div class="note">
			<div class="from-the-author">
				<span class="note-mark"><Icon name="note" size={11} /></span>
				<span>{t('cards-from-the-author')}</span>
			</div>
			<ul class="note-texts">
				{#each notes as note, index (index)}
					<li class="note-text"><AuthorText text={note} /></li>
				{/each}
			</ul>
			{#if moreNotes > 0}
				<p class="more-notes">{t('cards-more-notes', { count: moreNotes })}</p>
			{/if}
		</div>
	{/if}
</div>

<style>
	.hover-card {
		--card-alpha: 100%;
		--card-art: 48px;
		width: 320px;
		overflow: hidden;
		border-radius: var(--popover-radius);
		box-shadow: var(--popover-shadow);
		color: var(--on-band);
		font-family: var(--font-text);
		font-size: 12px;
		line-height: 1.4;
	}

	/* Over the tree, see-through at 10 %, as the card of a passive. */
	.hover-card.is-over-the-tree {
		--card-alpha: 90%;
	}

	/* The title and its subtitle in the middle of the height, from where the body starts, 12
	   pixels from the edge; the art at the right. */
	.head {
		display: flex;
		min-height: var(--card-art);
		background: color-mix(in srgb, var(--shade-deep) var(--card-alpha), transparent);
	}

	.title {
		flex: 1;
		align-self: center;
		min-width: 0;
		padding: 0 11px 0 12px;
	}

	.title-words {
		display: block;
		color: var(--title-colour, inherit);
		overflow: hidden;
		font-size: 14px;
		font-weight: 600;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.place {
		color: var(--on-band-weak);
		font-weight: 400;
	}

	.subtitle {
		overflow: hidden;
		color: var(--on-band-weak);
		font-size: 11px;
		text-overflow: ellipsis;
		white-space: nowrap;
		/* Not the cursor of a text: its tooltip, when cut, is the only thing to do on it. */
		cursor: default;
	}

	.art {
		position: relative;
		display: grid;
		flex: none;
		place-items: center;
		width: var(--card-art);
		height: var(--card-art);
		overflow: hidden;
	}

	.body,
	.note {
		padding: 9px 12px 10px;
	}

	.body {
		background: color-mix(in srgb, var(--card-body) var(--card-alpha), transparent);
	}

	/* A line between two notes, as between the notes of a group of passives (css/note-hover.css
	   of the mock-up). */
	.note-texts {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.note-text + .note-text {
		margin-top: 7px;
		padding-top: 6px;
		border-top: 1px solid var(--card-rule);
	}

	/* As under the notes of a group of passives (.app-note-more of the mock-up). */
	.more-notes {
		margin: 6px 0 0;
		font-size: 11px;
		color: var(--on-band-weak);
	}

	.note {
		background: color-mix(in srgb, var(--shade-deep) var(--card-alpha), transparent);
	}

	/* A card of a note alone: in the darker shade of the body whole; without art, its head no
	   higher than its title, 12 pixels over it and between it and the note (the owner,
	   2026-11-21, on a slider). */
	.is-note-alone .head,
	.is-note-alone .note {
		background: color-mix(in srgb, var(--card-body) var(--card-alpha), transparent);
	}

	.is-note-alone .head {
		min-height: 0;
		padding-top: 12px;
	}

	.is-note-alone .title {
		align-self: auto;
	}

	.is-note-alone .note {
		padding-top: 12px;
	}

	/* The title of the note, the same in every card: the mark of a note before the words, in the
	   weak grey (A4 of four, the owner, 2026-11-21). */
	.from-the-author {
		display: flex;
		align-items: center;
		gap: 5px;
		margin-bottom: 4px;
		color: var(--on-band-weak);
		font-size: 11px;
		line-height: 1.3;
	}

	/* Half a pixel up against the words (the owner, 2026-11-21, on a slider: the eye sets it on
	   the small letters). */
	.note-mark {
		display: inline-flex;
		flex: none;
		translate: 0 -0.5px;
	}
</style>
