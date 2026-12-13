<!-- The question of a row of the library asking whether to remove its build, in the place of its
     words (specs.md, Window layout; 2l2 of the mock-up): « Remove <name> for good? », that its tab
     closes too when it is open, then Remove, and Cancel, which the keyboard is on, and Esc. Laid
     out by the row it is drawn in (LibraryRow.svelte), beside its portrait. -->
<script lang="ts">
	import { t, tAround } from '#lib/i18n.ts';

	interface Props {
		/** The name of the build, as plain text. */
		name: string;
		/** Whether the build is open in a tab, which its removal closes. */
		isOpen: boolean;
		/** Called by Cancel and Esc: the row is to stop asking. */
		oncancel: () => void;
		/** Called by Remove: the build is to be removed. */
		onremove: () => void;
	}

	let { name, isOpen, oncancel, onremove }: Props = $props();

	const question = tAround('library-remove-ask', 'name');
	/**
	 * Where the words that describe Remove and Cancel to a screen reader are: the question, and
	 * that the tab closes too, each in one piece, which the parts the row cuts the name between
	 * aren't.
	 */
	const descriptionId = $props.id();
	const description = $derived(
		isOpen ? `${descriptionId}-question ${descriptionId}-tab-closes` : `${descriptionId}-question`
	);

	/** Stops asking on Esc, wherever the keyboard is in the row. */
	function cancelOnEscape(event: KeyboardEvent): void {
		if (event.key === 'Escape') {
			event.preventDefault();
			oncancel();
		}
	}

	/** Gives the keyboard to Cancel as the row starts asking, so that a key or a click again can't remove. */
	function focusAtOnce(button: HTMLButtonElement): void {
		button.focus();
	}
</script>

<span hidden id="{descriptionId}-question">{t('library-remove-ask', { name })}</span>
<span hidden id="{descriptionId}-tab-closes">{t('library-remove-tab-closes')}</span>
<span class="question">
	<span>{question.before}</span><bdi class="question-name">{name}</bdi><span>
		{question.after}
	</span>
	{#if isOpen}
		<span class="tab-closes">{t('library-remove-tab-closes')}</span>
	{/if}
</span>
<button
	type="button"
	class="remove"
	aria-describedby={description}
	onclick={onremove}
	onkeydown={cancelOnEscape}
>
	{t('library-remove')}
</button>
<button
	type="button"
	class="cancel"
	aria-describedby={description}
	onclick={oncancel}
	onkeydown={cancelOnEscape}
	{@attach focusAtOnce}
>
	{t('library-remove-cancel')}
</button>

<style>
	/* Its spaces kept, those a translation puts around the name too. */
	.question {
		flex: 1;
		min-width: 0;
		display: flex;
		white-space: pre;
	}

	.question > span {
		flex: none;
	}

	.question-name {
		flex: 0 1 auto;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.tab-closes {
		margin-left: 6px;
		color: var(--weak);
	}

	.remove,
	.cancel {
		flex: none;
		height: 32px;
		padding: 0 14px;
		border: none;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	.remove {
		background: var(--error-button);
		color: var(--on-error);
	}

	.remove:hover {
		background: var(--error-button-hover);
	}

	.cancel {
		background: none;
		color: var(--weak);
	}

	.cancel:hover {
		color: var(--text);
	}
</style>
