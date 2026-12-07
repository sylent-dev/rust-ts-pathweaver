<!-- A card on hover fixed on the page (specs.md, Window layout, « The cards on hover »;
     openOnHover of js/hover-card.js and css/hover-card.css of the mock-up), never following the
     pointer: what it shows from its state (card-on-hover.svelte.ts), at the position its content
     gives from its size once drawn. Moved to the end of the page, so that neither a box that cuts
     what overflows it nor a container of the layout holds it. It fades in and out in 120 ms, at
     once when the system asks for less motion; it stays open while the pointer is on it, but the
     card of a passive on the tree, which lets the pointer through to the passives it covers
     (takesThePointer); a scroll of the page closes it at once, since it moves what carries it. -->
<script lang="ts" generics="Content extends ContentOfCard">
	import type { Snippet } from 'svelte';
	import type { CardOnHover, ContentOfCard } from './card-on-hover.svelte.ts';
	import type { CardPosition } from './card-placement.ts';

	interface Props {
		card: CardOnHover<Content>;
		/** The card drawn for what it shows. */
		children: Snippet<[Content]>;
		/**
		 * Whether it takes the pointer, staying open while the pointer is on it (the default);
		 * otherwise the pointer goes through it, and what carries it closes it.
		 */
		takesThePointer?: boolean;
	}

	let { card, children, takesThePointer = true }: Props = $props();

	let element = $state<HTMLElement>();
	let position = $state<CardPosition>({ left: 0, top: 0 });

	/** Moves the card to the end of the page while it is there. */
	function toEndOfPage(node: HTMLElement): () => void {
		document.body.append(node);
		return () => node.remove();
	}

	// Placed again once what it shows is drawn, from its size.
	$effect(() => {
		const content = card.content;
		if (element === undefined || content === undefined || !card.isOpen) return;
		const { clientWidth, clientHeight } = document.documentElement;
		position = content.position(
			{ width: element.offsetWidth, height: element.offsetHeight },
			{ width: clientWidth, height: clientHeight }
		);
	});

	// A scroll of the page moves what carries it: it closes at once.
	$effect(() => {
		if (!card.isOpen) return;
		const close = () => card.close();
		addEventListener('scroll', close, { capture: true, passive: true });
		return () => removeEventListener('scroll', close, { capture: true });
	});
</script>

<div
	class={['pinned-card', card.isOpen && 'is-open', takesThePointer && 'takes-the-pointer']}
	style:left="{position.left}px"
	style:top="{position.top}px"
	role="presentation"
	onpointerenter={() => card.stay()}
	onpointerleave={() => card.closeSoon()}
	bind:this={element}
	{@attach toEndOfPage}
>
	{#if card.content !== undefined}
		{@render children(card.content)}
	{/if}
</div>

<style>
	/* Hidden, it fades out, then leaves (its visibility, once the fade is over) and lets the
	   pointer through; shown, it takes the pointer when it is to stay open while the pointer is on
	   it, and lets it through otherwise, as the card of a passive on the tree (specs.md, Passive
	   tree). */
	.pinned-card {
		position: fixed;
		z-index: 20;
		opacity: 0;
		visibility: hidden;
		pointer-events: none;
		transition:
			opacity var(--card-fade),
			visibility 0s var(--card-fade);
	}

	.pinned-card.is-open {
		opacity: 1;
		visibility: visible;
		transition:
			opacity var(--card-fade),
			visibility 0s;
	}

	.pinned-card.is-open.takes-the-pointer {
		pointer-events: auto;
	}

	@media (prefers-reduced-motion: reduce) {
		.pinned-card,
		.pinned-card.is-open {
			transition: none;
		}
	}
</style>
