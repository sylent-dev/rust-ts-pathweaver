<!-- A row of the library (specs.md, Window layout; 2l2 of the mock-up), 56 pixels high, a shade
     lighter one row in two, lighter still on hover: a button the width of the row, which opens the
     build, or shows its tab when it is open; the portrait square the full height of the row, in
     colour; the name, cut to fit, in full in its title, over « by author · ascendancy (class) ·
     levels 1–100 »; when it was opened last; the bin, which makes the row ask, in its place, in a
     red shade, whether to remove the build for good, and say that its tab closes too when it is
     open: Remove, or Cancel, which the keyboard is on, and Esc. -->
<script lang="ts">
	import { tick } from 'svelte';
	import { BYLINE_SEPARATOR } from '#lib/build/byline.ts';
	import BuildName from '#lib/build/BuildName.svelte';
	import BuildPortrait from '#lib/build/BuildPortrait.svelte';
	import { plainName } from '#lib/build/build-name.ts';
	import { pageAscendancy, SMALL_PORTRAIT_SIDE } from '#lib/build/named-ascendancy.ts';
	import { t, tAround } from '#lib/i18n.ts';
	import Icon from '#lib/icons/Icon.svelte';
	import type { LibraryRow } from './library-rows.svelte.ts';
	import { openFromLibrary } from './open-from-library.ts';
	import { openedAtWords } from './opened-at-words.ts';

	interface Props {
		row: LibraryRow;
		/** Whether its build is open in a tab, which its removal closes. */
		isOpen: boolean;
		/** Whether the row asks whether to remove its build, in its place. */
		isAsking: boolean;
		/** Called by its bin: the row is to ask. */
		onask: () => void;
		/** Called by Cancel and Esc: the row is to stop asking. */
		oncancel: () => void;
		/** Called by Remove: the build is to be removed. */
		onremove: () => void;
	}

	let { row, isOpen, isAsking, onask, oncancel, onremove }: Props = $props();

	/** The side of the portrait, the height of the row (the mock-up, css/library.css). */
	const PORTRAIT_SIDE_PIXELS = 56;

	const by = tAround('build-by', 'author');
	const ascendancy = $derived(pageAscendancy(row.ascendancy, SMALL_PORTRAIT_SIDE));
	const levels = $derived(
		row.levels.isSnapshot
			? t('library-snapshot')
			: t('library-levels', { lowest: row.levels.lowest, highest: row.levels.highest })
	);
	const name = $derived(plainName(row.name));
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

	let openButton: HTMLButtonElement | undefined = $state();
	let bin: HTMLButtonElement | undefined = $state();

	/** Gives the keyboard to the button that opens the build, once the row is drawn again. */
	export async function focusOpen(): Promise<void> {
		await tick();
		openButton?.focus();
	}

	/** Gives the keyboard to the bin, once the row is drawn again. */
	export async function focusBin(): Promise<void> {
		await tick();
		bin?.focus();
	}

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

{#if isAsking}
	<li class="row is-asking">
		<BuildPortrait {ascendancy} sidePixels={PORTRAIT_SIDE_PIXELS} />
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
	</li>
{:else}
	<li class="row">
		<button
			type="button"
			class="open"
			bind:this={openButton}
			onclick={() => void openFromLibrary(row.contentKey)}
		>
			<BuildPortrait {ascendancy} sidePixels={PORTRAIT_SIDE_PIXELS} />
			<span class="words">
				<!-- Its title on the name it shows in full, not on the button, whose name a screen reader
				     already reads from its words. -->
				<span class="name" title={name}><BuildName name={row.name} /></span>
				<span class="meta">
					{#if row.author !== undefined}
						{by.before}<bdi>{row.author}</bdi>{by.after}{BYLINE_SEPARATOR}
					{/if}
					{#if ascendancy?.kind === 'known'}
						{t('library-ascendancy', {
							ascendancy: ascendancy.name,
							characterClass: ascendancy.characterClass
						})}{BYLINE_SEPARATOR}
					{:else if ascendancy?.kind === 'unknown'}
						<bdi>{ascendancy.id}</bdi>{BYLINE_SEPARATOR}
					{/if}
					{levels}
				</span>
			</span>
			<span class="opened-at">{openedAtWords(row.openedAtMs, Date.now())}</span>
		</button>
		<button
			type="button"
			class="bin"
			bind:this={bin}
			aria-label={t('library-remove-label')}
			title={t('library-remove-label')}
			onclick={onask}
		>
			<Icon name="bin" size={16} />
		</button>
	</li>
{/if}

<style>
	.row {
		display: flex;
		align-items: center;
		height: 56px;
		background: var(--row);
		transition: background-color 0.2s;
	}

	.row:nth-child(even) {
		background: var(--row-even);
	}

	.row:not(.is-asking):hover {
		background: var(--row-hover);
	}

	.open {
		flex: 1;
		min-width: 0;
		display: flex;
		align-items: center;
		gap: 16px;
		height: 100%;
		padding: 0;
		border: none;
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}

	.words {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 3px;
	}

	.name,
	.meta {
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.name {
		font-size: var(--size-text-up);
		font-weight: 600;
	}

	.meta {
		color: var(--weak);
		font-size: var(--size-note-up);
	}

	.opened-at {
		flex: none;
		width: 124px;
		white-space: nowrap;
		color: var(--weak);
		font-family: var(--font-number);
		font-variant-numeric: tabular-nums;
		font-size: var(--size-note);
		text-align: right;
	}

	/* Its lid lifts on hover (Icon.svelte). */
	.bin {
		flex: none;
		display: grid;
		place-items: center;
		width: 56px;
		height: 56px;
		margin-left: 16px;
		padding: 0;
		border: none;
		background: none;
		color: var(--weak);
		cursor: pointer;
		transition: color 0.2s;
	}

	.bin:hover {
		--icon-lid-rise: 1px;
		color: var(--error);
	}

	/* The row that asks, in its place: a red shade, the name cut before the words around it. */
	.row.is-asking {
		gap: 16px;
		padding-right: 10px;
		background: color-mix(in srgb, var(--error) 12%, transparent);
	}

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
