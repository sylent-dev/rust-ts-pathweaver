<!-- The About tab of a build (specs.md, Window layout: the About tab; 2k3 of the mock-up), as high
     as the Overview, scrolling inside, on the graph paper of the blocks: the colophon at the left
     on a pane as dark as a slot (Colophon.svelte), the description at the right at the width of
     a page of text, behind it the mark of a note of the author as a watermark; the warnings over
     the description, when the build has any or the game data couldn't load, in a column of
     460 pixels of their own between the colophon and the description in a wide window. The file
     to download and where the game reads the builds (7) come with their step. -->
<script lang="ts" module>
	/** The id of the box of the About tab that scrolls, which « N warnings » of the header scrolls. */
	export const ABOUT_TAB_ID = 'about-tab';
</script>

<script lang="ts">
	import type { OpenedBuild } from '#lib/core.ts';
	import { t } from '#lib/i18n.ts';
	import Icon from '#lib/icons/Icon.svelte';
	import AuthorText from '#lib/markup/AuthorText.svelte';
	import { pageWarningsPanelContent } from '#lib/warnings/warning-lines.ts';
	import WarningsPanel from '#lib/warnings/WarningsPanel.svelte';
	import Colophon from './Colophon.svelte';

	interface Props {
		build: OpenedBuild;
	}

	let { build }: Props = $props();

	const warningsPanelContent = $derived(pageWarningsPanelContent(build));
</script>

<div id={ABOUT_TAB_ID} class="about-tab">
	<div class="about graph-paper">
		<Colophon {build} />
		<div class="warnings-and-description">
			{#if warningsPanelContent.isPanelDrawn}
				<div class="warnings-frame"><WarningsPanel content={warningsPanelContent} /></div>
			{/if}
			<div class="description-pane">
				<span class="watermark"><Icon name="note" size={240} /></span>
				{#if build.description === undefined}
					<p class="none">{t('about-no-description')}</p>
				{:else}
					<div class="description"><AuthorText text={build.description} /></div>
				{/if}
			</div>
		</div>
	</div>
</div>

<style>
	.about-tab {
		height: var(--build-tab-height);
		overflow-y: auto;
		box-sizing: border-box;
		background: var(--side-column);
		scrollbar-width: thin;
	}

	.about {
		display: flex;
		box-sizing: border-box;
		min-height: 100%;
		font-size: 13px;
		line-height: 1.5;
	}

	/* The warnings over the description, each at the width of a page of text. */
	.warnings-and-description {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	.warnings-frame {
		max-width: 600px;
		padding: 24px 32px 0;
	}

	.description-pane {
		position: relative;
		isolation: isolate;
		flex: 1;
		max-width: 600px;
		padding: 24px 32px 28px;
	}

	/* Under the warnings, in a window narrower than 1,600 pixels. */
	@container window (width < 1600px) {
		.warnings-frame + .description-pane {
			padding-top: 26px;
		}
	}

	/* The mark of a note, filled, 240 pixels, in the middle of the part, behind the words, at 3 %
	   (2k3b, the owner, 2026-11-21, on a slider; its outline set aside). */
	.watermark {
		position: absolute;
		top: 50%;
		left: 50%;
		z-index: -1;
		display: flex;
		translate: -50% -50%;
		color: var(--text);
		opacity: 0.03;
		pointer-events: none;
	}

	/* The author's words, colours and styles; a long address breaks where it must. */
	.description {
		font-size: 13.5px;
		line-height: 1.6;
		overflow-wrap: anywhere;
	}

	.none {
		margin: 0;
		color: var(--weak);
		font-size: 12.5px;
	}

	/* A wide window (2k4, from 1,600 pixels): the warnings in a column of their own between the
	   colophon and the description, the description a little wider. */
	@container window (min-width: 1600px) {
		.warnings-and-description {
			flex-direction: row;
		}

		.warnings-frame {
			flex: none;
			width: 460px;
			max-width: none;
			box-sizing: border-box;
			padding: 24px 32px 28px;
		}

		.description-pane {
			max-width: 680px;
		}
	}
</style>
