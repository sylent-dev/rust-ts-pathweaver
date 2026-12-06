// The frames of the game a passive of the tree is drawn in, after its kind, the builds the game
// offers it to and whether the build has taken it.

import { describe, expect, it } from 'vitest';
import type { PassiveKind, PassiveOffer } from '#lib/core.ts';
import { frameNameOf, type TakenOrNot } from './tree-art.ts';

const KINDS: PassiveKind[] = [
	'small',
	'attribute',
	'notable',
	'keystone',
	'jewelSocket',
	'classStart',
	'ascendancyStart'
];

/** The frame of each kind of passive the game offers so, not taken then taken. */
function framesOffered(offer: PassiveOffer): [PassiveKind, ...(string | undefined)[]][] {
	const takenOrNot: TakenOrNot[] = ['notTaken', 'taken'];
	return KINDS.map((kind) => [
		kind,
		...takenOrNot.map((taken) => frameNameOf({ kind, offer }, taken))
	]);
}

describe('the frame of a passive', () => {
	it('is that of its kind for a passive of every build, none for the start of a class', () => {
		expect(framesOffered('everyBuild')).toEqual([
			['small', 'PSSkillFrame', 'PSSkillFrameActive'],
			['attribute', 'PSSkillFrame', 'PSSkillFrameActive'],
			['notable', 'NotableFrameUnallocated', 'NotableFrameAllocated'],
			['keystone', 'KeystoneFrameUnallocated', 'KeystoneFrameAllocated'],
			['jewelSocket', 'JewelFrameUnallocated', 'JewelFrameAllocated'],
			['classStart', undefined, undefined],
			['ascendancyStart', 'AscendancyStartNode', 'AscendancyStartNode']
		]);
	});

	it('is that of the ascendancies for a small passive and a notable of an ascendancy', () => {
		expect(framesOffered('itsAscendancy')).toEqual([
			['small', 'AscendancyFrameNormalUnallocated', 'AscendancyFrameNormalAllocated'],
			['attribute', 'AscendancyFrameNormalUnallocated', 'AscendancyFrameNormalAllocated'],
			['notable', 'AscendancyFrameNotableUnallocated', 'AscendancyFrameNotableAllocated'],
			['keystone', 'KeystoneFrameUnallocated', 'KeystoneFrameAllocated'],
			['jewelSocket', 'JewelFrameUnallocated', 'JewelFrameAllocated'],
			['classStart', undefined, undefined],
			['ascendancyStart', 'AscendancyStartNode', 'AscendancyStartNode']
		]);
	});

	it('is that of the Oracle for a small passive and a notable the game offers to one ascendancy alone', () => {
		expect(framesOffered('oneAscendancyAlone')).toEqual([
			['small', 'OracleFrameUnallocated', 'OracleFrameAllocated'],
			['attribute', 'OracleFrameUnallocated', 'OracleFrameAllocated'],
			['notable', 'OracleFrameNotableUnallocated', 'OracleFrameNotableAllocated'],
			['keystone', 'KeystoneFrameUnallocated', 'KeystoneFrameAllocated'],
			['jewelSocket', 'JewelFrameUnallocated', 'JewelFrameAllocated'],
			['classStart', undefined, undefined],
			['ascendancyStart', 'AscendancyStartNode', 'AscendancyStartNode']
		]);
	});
});
