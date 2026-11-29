// The names the page gives the ids of a build (specs.md, Unknown and invalid entries): the name of
// the game when the game data know the id, else the end of the id; one rule for every part of the
// page that names a gem.

import type { GameData } from './game-data.ts';

/**
 * The end of an id, past its last « / », as the page names what the game data don't know
 * (`Metadata/Items/Gems/SkillGemBoneshatter` is `SkillGemBoneshatter`); the whole id when
 * nothing follows its last « / ». The same rule as `IgnoredEntry::id_start` of the core
 * (`crates/build-file/src/ignored.rs`), which gives the start of an id ignored, its cases tested
 * in the core too: the page names an id the core lets cross whole, the core cuts one that
 * mustn't.
 */
export function idEnd(id: string): string {
	return id.slice(id.lastIndexOf('/') + 1) || id;
}

/**
 * The name of a gem: the game's when the game data know it, else the end of its id, as while they
 * load or when they couldn't (`gameData` none).
 */
export function gemName(id: string, gameData: Pick<GameData, 'gem'> | undefined): string {
	return gameData?.gem(id)?.name ?? idEnd(id);
}
