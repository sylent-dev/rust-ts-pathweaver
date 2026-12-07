<!-- The title of the note of an author, the same in every card on hover and in the box of the
     Inventory tab (specs.md, Window layout, « The cards on hover »; A4 of four, the owner,
     2026-11-21): « From the author » in the weak grey, 11 pixels, after the mark of a note, half a
     pixel up against the words. -->
<script lang="ts">
	import { t } from '#lib/i18n.ts';
	import Icon from '#lib/icons/Icon.svelte';
</script>

<div class="from-the-author">
	<span class="note-mark"><Icon name="note" size={11} /></span>
	<span>{t('cards-from-the-author')}</span>
</div>

<style>
	.from-the-author {
		display: flex;
		align-items: center;
		gap: 5px;
		margin-bottom: 4px;
		color: var(--on-band-weak);
		font-size: var(--size-fine);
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
