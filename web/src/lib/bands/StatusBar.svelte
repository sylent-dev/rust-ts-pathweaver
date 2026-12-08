<!-- The status bar (specs.md, The donations), at the bottom of the page of a build and of the
     library, in place of the foot of the site: 28 pixels in the colour of the tree and its graph
     paper, set apart from the blocks over it, without a line over it; on the left the version of the
     game whose data the website reads, the game named so that it isn't taken for the version of
     Pathweaver, in the weak grey; on the right Discord and Support (the page of the author on Ko-fi),
     in the accent, the colour of the text on hover, each in a new tab. -->
<script lang="ts">
	import { GAME_VERSION } from '#lib/game-data/format.ts';
	import { t } from '#lib/i18n.ts';
	import { outsideLink } from '#lib/site/outside-link.ts';
	import { DISCORD_URL, KO_FI_URL } from '#lib/site/site-links.ts';
</script>

<footer class="status-bar graph-paper" aria-label={t('status-bar')}>
	<span>{t('status-bar-game-version', { version: GAME_VERSION })}</span>
	<span class="links">
		<a class="link" {...outsideLink(DISCORD_URL, t('status-bar-discord'))}>
			{t('status-bar-discord')}
		</a>
		<a class="link" {...outsideLink(KO_FI_URL, t('status-bar-support'))}>
			{t('status-bar-support')}
		</a>
	</span>
</footer>

<style>
	.status-bar {
		flex: none;
		display: flex;
		align-items: center;
		gap: 16px;
		height: 28px;
		padding: 0 14px;
		background: var(--tree-surface);
		color: var(--weak);
		font-size: var(--size-note);
		white-space: nowrap;
	}

	.links {
		display: flex;
		gap: 18px;
		margin-left: auto;
	}

	.link {
		color: var(--accent);
		font-weight: 600;
		text-decoration: none;
		transition: color var(--hover-fade);
	}

	.link:hover {
		color: var(--text);
	}
</style>
