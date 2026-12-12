// The passives of the sample build of the website (`static/sample.build`) read along the passive
// tree of the game data of the page, through the core: the test to run again at each new version
// of the game data (the `update-poe2-data` skill), whose tree may move or rename a passive the
// sample takes.

import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { type DrawnTree, KeptBuild, type MarkupPiece, readBuildFile } from '#lib/core.ts';
import { type GameData, loadGameData } from './game-data.ts';

const sampleFile = readFileSync(new URL('../../../static/sample.build', import.meta.url));

/** What a test reads of the sample build, kept by the core while it reads, then let go. */
function readTheSample<Read>(read: (sample: KeptBuild) => Read): Read {
	const sample = readBuildFile(sampleFile);
	if (!(sample instanceof KeptBuild)) {
		throw new Error(`not a build: ${JSON.stringify(sample)}`);
	}
	try {
		return read(sample);
	} finally {
		sample.free();
	}
}

/** The place of a passive among those drawn, by the id of its texts, which the tree must draw. */
function placeOf(textsId: string, drawn: DrawnTree): number {
	const place = drawn.passives.findIndex((passive) => passive.textsId === textsId);
	if (place === -1) {
		throw new Error(`no ${textsId} among the passives drawn for the sample`);
	}
	return place;
}

describe('the passives of the sample build', () => {
	let tree: GameData['passiveTree'];
	beforeAll(async () => {
		tree = (await loadGameData()).passiveTree;
	});

	it('draws the seventeen passives of its Deadeye at the centre of the tree, beside those of every build', () => {
		const drawnForTheSample = readTheSample((sample) => sample.drawnTree(tree.kept));
		// crates/passive-tree/src/game_version.rs: 4,299 for `Ranger1` at 1.0.0.
		const passivesOfItsAscendancy = drawnForTheSample.passives.filter(
			(passive) => passive.offer === 'itsAscendancy'
		);
		expect(passivesOfItsAscendancy.map((passive) => passive.textsId)).toContain(
			'AscendancyRanger1Start'
		);
		expect(drawnForTheSample.passives.length).toBe(
			tree.drawn.passives.length + passivesOfItsAscendancy.length
		);
		expect(passivesOfItsAscendancy).toHaveLength(17);
	});

	it('takes every passive at 100, each by its place among those drawn, and spends every point of its Deadeye', () => {
		const { drawnForTheSample, atLevel100 } = readTheSample((sample) => ({
			drawnForTheSample: sample.drawnTree(tree.kept),
			atLevel100: sample.treeAt(tree.kept, 100)
		}));
		// crates/passive-tree/src/sample_build.rs.
		expect(atLevel100.passives.every((passive) => passive.state !== 'takenLater')).toBe(true);
		const textsIdsAt100 = atLevel100.passives.map(
			(passive) => drawnForTheSample.passives[passive.drawnPlace]?.textsId
		);
		expect(textsIdsAt100).not.toContain(undefined);
		expect(textsIdsAt100).toContain('AscendancyRanger1Start');
		expect(atLevel100.pointsSpent).toEqual({
			shared: 87,
			firstSet: 2,
			secondSet: 2,
			ascendancy: 8,
			ascendancyPoints: 8
		});
	});

	it('gives the card of a passive read on hover, taken at 38, with the note of the sample', () => {
		const coldCards = readTheSample((sample) => {
			const placeOfCold = placeOf('cold_penetration8', sample.drawnTree(tree.kept));
			return [37, 38].map((level) => sample.passiveOnItsCard(tree.kept, placeOfCold, level));
		});
		expect(coldCards.map((card) => card.kind)).toEqual(['takenLater', 'takenSince']);
		expect(coldCards.map((card) => (card.kind === 'notTaken' ? undefined : card.level))).toEqual([
			38, 38
		]);
		const coldNote = coldCards[1]?.kind === 'takenSince' ? coldCards[1].authorNotes : undefined;
		const wordsOf = (piece: MarkupPiece) => (piece.kind === 'text' ? [piece.text] : []);
		expect(coldNote?.notes.flatMap((note) => note.pieces.flatMap(wordsOf))).toEqual([
			'The cold of Ice Shot goes through their resistances from here.'
		]);
	});

	it('leaves the tree without a build as it was, none of an ascendancy, once the sample has read it', () => {
		readTheSample((sample) => {
			const placeOfCold = placeOf('cold_penetration8', sample.drawnTree(tree.kept));
			sample.treeAt(tree.kept, 100);
			sample.passiveOnItsCard(tree.kept, placeOfCold, 38);
		});
		expect(tree.drawn.passives.every((passive) => passive.offer === 'everyBuild')).toBe(true);
		expect(tree.kept.drawnWithoutABuild()).toEqual(tree.drawn);
	});
});
