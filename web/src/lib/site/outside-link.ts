// A link out of the website: in a new tab, so that the builds open stay open, which its name says
// to a screen reader (WCAG G201), without giving the site it opens a hold on this page.

import { t } from '#lib/i18n.ts';

/** The attributes of a link out of the website, to spread on its `<a>`: `{...outsideLink(…)}`. */
export function outsideLink(
	href: string,
	label: string
): { href: string; target: '_blank'; rel: string; 'aria-label': string } {
	return {
		href,
		target: '_blank',
		rel: 'noopener noreferrer',
		'aria-label': t('site-link-new-tab', { label })
	};
}
