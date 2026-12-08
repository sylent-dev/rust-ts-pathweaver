// A size in bytes as the page writes it: of the file of a build, under « Download .build », and of
// an id too long, in its warning (specs.md, Unknown and invalid entries).

import { t } from '#lib/i18n.ts';

/** The bytes in a kilobyte, as the systems of the players count the size of a file. */
const BYTES_IN_A_KILOBYTE = 1024;

/** A size in bytes, « 630 bytes », in kilobytes from 1,024 bytes, « 44 KB ». */
export function byteCountWords(byteCount: number): string {
	return byteCount < BYTES_IN_A_KILOBYTE
		? t('byte-count', { bytes: byteCount })
		: t('kilobyte-count', { kilobytes: Math.round(byteCount / BYTES_IN_A_KILOBYTE) });
}
