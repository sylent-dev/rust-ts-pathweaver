import { expect, it } from 'vitest';
import { checkRepoeVersion, POB_COMMIT, pobFile, pobFolder, repoeFile } from './sources.ts';

it('accepts RePoE at the version converted, or at one of its builds', () => {
	expect(() => checkRepoeVersion('0.5.5.10', '0.5.5')).not.toThrow();
	expect(() => checkRepoeVersion('0.5.5', '0.5.5')).not.toThrow();
});

it('stops when RePoE is at another version, one that merely begins the same included', () => {
	expect(() => checkRepoeVersion('0.5.5.10', '0.5.2')).toThrow(
		'RePoE is at 0.5.5.10, not at the version converted, 0.5.2.'
	);
	expect(() => checkRepoeVersion('0.5.50.1', '0.5.5')).toThrow(
		'RePoE is at 0.5.50.1, not at the version converted, 0.5.5.'
	);
});

it('keeps a file of RePoE as one file of the cache, its address escaped', () => {
	expect(repoeFile('Art/2DArt/SkillIcons/4k/Walker of the Wilds.webp')).toEqual({
		url: 'https://repoe-fork.github.io/poe2/Art/2DArt/SkillIcons/4k/Walker%20of%20the%20Wilds.webp',
		name: 'repoe-Art-2DArt-SkillIcons-4k-Walker of the Wilds.webp'
	});
});

it('reads Path of Building at its commit, a file as raw text and a folder through the API of GitHub', () => {
	expect(pobFile('src/Data/Uniques/ring.lua')).toEqual({
		url: `https://raw.githubusercontent.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/${POB_COMMIT}/src/Data/Uniques/ring.lua`,
		name: `pob-${POB_COMMIT}-src-Data-Uniques-ring.lua`
	});
	expect(pobFolder('src/Data/Uniques')).toEqual({
		url: `https://api.github.com/repos/PathOfBuildingCommunity/PathOfBuilding-PoE2/contents/src/Data/Uniques?ref=${POB_COMMIT}`,
		name: `pob-${POB_COMMIT}-src-Data-Uniques-folder.json`
	});
});
