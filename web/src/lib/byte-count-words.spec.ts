import { describe, expect, it } from 'vitest';
import { byteCountWords } from './byte-count-words.ts';

describe('a size in bytes', () => {
	it('is written in bytes under 1,024 bytes, in kilobytes rounded from there', () => {
		expect([0, 630, 1023, 1024, 1535, 1536, 45_000].map(byteCountWords)).toEqual([
			'0 bytes',
			'630 bytes',
			'1,023 bytes',
			'1 KB',
			'1 KB',
			'2 KB',
			'44 KB'
		]);
	});
});
