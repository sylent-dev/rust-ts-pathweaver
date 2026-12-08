// When a build of the library was opened last, in words (specs.md, Window layout: « today,
// 18:02 », « yesterday, 21:30 », « 12 Nov », « 12 Nov 2025 » in another year), by the calendar
// and the clock of the browser.

import { t } from '#lib/i18n.ts';

/** When a build was opened last, in words, from the time it is now. */
export function openedAtWords(openedAtMs: number, nowMs: number): string {
	const locale = t('library-date-locale');
	const opened = new Date(openedAtMs);
	const now = new Date(nowMs);
	const time = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(
		opened
	);
	if (isSameDay(opened, now)) {
		return t('library-opened-today', { time });
	}
	if (isSameDay(opened, dayBefore(now))) {
		return t('library-opened-yesterday', { time });
	}
	return new Intl.DateTimeFormat(locale, {
		day: 'numeric',
		month: 'short',
		year: opened.getFullYear() === now.getFullYear() ? undefined : 'numeric'
	}).format(opened);
}

/** Whether two times fall on the same day of the calendar of the browser. */
function isSameDay(one: Date, other: Date): boolean {
	return (
		one.getFullYear() === other.getFullYear() &&
		one.getMonth() === other.getMonth() &&
		one.getDate() === other.getDate()
	);
}

/** The same time of the day before, by the calendar: a day of 23 or 25 hours included. */
function dayBefore(date: Date): Date {
	const before = new Date(date);
	before.setDate(date.getDate() - 1);
	return before;
}
