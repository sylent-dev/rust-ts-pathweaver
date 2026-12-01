<!-- The way back to the home page, at the end of a page of text (specs.md, Window layout: the FAQ;
     the owner, 2026-12-01, « H3 Fill »): 46 pixels high, a thin line of the weak grey at 45 % around
     its label, the one border of the site; under the pointer or the focus, the blue of the blades of
     the foot fills it from the left in 0.35 s, its text white, and empties to the right when the
     pointer leaves; at once when the system asks for less motion. Its words at the size of the text
     of its page. -->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { t } from '#lib/i18n.ts';
</script>

<a class="back" href={resolve('/')}>{t('text-back-home')}</a>

<style>
	.back {
		position: relative;
		isolation: isolate;
		display: inline-flex;
		align-items: center;
		min-height: 46px;
		padding: 0 24px;
		box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--weak) 45%, transparent);
		color: var(--text);
		font-weight: 600;
		letter-spacing: 0.01em;
		white-space: nowrap;
		text-decoration: none;
	}

	/* The fill says the focus too: no ring around it. */
	.back:is(:hover, :focus-visible) {
		outline: none;
		color: var(--highlight);
	}

	/* The white on the blue, 4.07:1, under the 4.5:1 of WCAG for a text of this size, accepted by
	   the owner (2026-12-01). */
	.back::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -1;
		background: color-mix(in srgb, var(--accent) 75%, var(--page));
		scale: 0 1;
		transform-origin: right;
		transition: scale 0.35s var(--ease-out-soft);
	}

	.back:is(:hover, :focus-visible)::before {
		scale: 1 1;
		transform-origin: left;
	}

	@media (prefers-reduced-motion: reduce) {
		.back::before {
			transition: none;
		}
	}
</style>
