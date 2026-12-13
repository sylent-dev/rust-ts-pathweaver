<!-- « by author · ascendancy class » under the name of a build, in its header and its colophon,
     and « by author · ascendancy (class) · levels 1–100 » in its row of the library (specs.md,
     Window layout): the author and an ascendancy the game data don't know, both written by a
     stranger, each in an isolate of its direction; « by » without an author, and « · » without
     what it parts, left out. Its parent sets the colour of the class (--class-colour, the colour
     of the line). -->
<script lang="ts">
	import { t, tAround } from '#lib/i18n.ts';
	import { BYLINE_SEPARATOR } from './byline.ts';
	import type { NamedAscendancy } from './named-ascendancy.ts';

	interface Props {
		author: string | undefined;
		ascendancy: NamedAscendancy | undefined;
		/**
		 * How a known ascendancy is written: its name and its class in its colour, in the header and
		 * the colophon; its class in brackets, in a row of the library.
		 */
		ascendancyWords?: 'nameAndClass' | 'classInBrackets';
		/** What ends the line after a « · », in a row of the library: its levels. */
		tail?: string;
	}

	let { author, ascendancy, ascendancyWords = 'nameAndClass', tail }: Props = $props();

	const by = tAround('build-by', 'author');
	/** What parts the author from the ascendancy or the tail, none without them. */
	const afterAuthor = $derived(
		ascendancy !== undefined || tail !== undefined ? BYLINE_SEPARATOR : ''
	);
	/** What parts the ascendancy from the tail, none without it. */
	const beforeTail = $derived(tail === undefined ? '' : BYLINE_SEPARATOR);
</script>

{#if author !== undefined}
	{by.before}<bdi>{author}</bdi>{by.after}{afterAuthor}
{/if}
{#if ascendancy?.kind === 'known' && ascendancyWords === 'classInBrackets'}
	{t('library-ascendancy', {
		ascendancy: ascendancy.name,
		characterClass: ascendancy.characterClass
	})}{beforeTail}
{:else if ascendancy?.kind === 'known'}
	{ascendancy.name} <span class="class">{ascendancy.characterClass}</span>{beforeTail}
{:else if ascendancy?.kind === 'unknown'}
	<bdi>{ascendancy.id}</bdi>{beforeTail}
{/if}
{tail ?? ''}

<style>
	.class {
		color: var(--class-colour, inherit);
	}
</style>
