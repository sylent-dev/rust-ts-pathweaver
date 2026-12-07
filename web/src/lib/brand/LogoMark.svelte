<!-- SPDX-FileCopyrightText: 2026 Sylent
     SPDX-License-Identifier: CC-BY-NC-ND-4.0 (LICENSE-BRAND.md) -->
<!-- The mark of Pathweaver, drawn by the owner (2026-11-17): two rings of a triangle pointing down,
     the outer one three bars in the accent, the inner one a P in the colour of the text around it.
     Its paths (logo-mark.ts) are those the mock-up builds from its rules (docs/mockups/pathweaver/
     js/logo-mark.js, the weight 88 · Bold), written out once: the weight is decided, nothing here
     computes it; the favicon (static/favicon.svg) draws the same. Its parent sets the side of its
     square (--logo-mark-side, var(--brand-mark-size): the side of the mark of the brand) and the ink
     of its outer ring (--logo-mark-frame, the accent by default); its P is in the colour of the text
     around it. -->
<script lang="ts">
	import { LOGO_MARK_FRAME_PATH, LOGO_MARK_P_PATH, LOGO_MARK_VIEW_BOX } from './logo-mark.ts';
</script>

<svg
	class="mark"
	xmlns="http://www.w3.org/2000/svg"
	viewBox={LOGO_MARK_VIEW_BOX}
	aria-hidden="true"
>
	<path class="frame" d={LOGO_MARK_FRAME_PATH} />
	<path class="p" d={LOGO_MARK_P_PATH} />
</svg>

<style>
	.mark {
		flex: none;
		display: block;
		width: var(--logo-mark-side, var(--brand-mark-size));
		height: var(--logo-mark-side, var(--brand-mark-size));
	}

	.frame {
		fill: var(--logo-mark-frame, var(--accent));
	}

	.p {
		fill: currentColor;
	}
</style>
