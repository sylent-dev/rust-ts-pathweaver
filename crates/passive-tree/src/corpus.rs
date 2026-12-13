//! The passives of the builds of the corpus (`docs/build-files-in-the-wild.md`) on the tree of
//! the version, whose files are kept out of Git in `inputs/builds/`. Run it with
//! `cargo test -p pathweaver-passive-tree corpus -- --ignored`.

use std::collections::{BTreeMap, BTreeSet};
use std::path::Path;

use pathweaver_build_file::{
    Build, Change, Entry, LevelRange, PassiveGroup, PassiveInSet, WeaponSet, WithoutTheTree,
};

use crate::fixtures::{
    assert_listed_when_not_drawn, ids_taken_in_the_changes, tree_of_the_version,
};
use crate::{DrawnPlace, NotDrawnReason, PassiveNotDrawn, TakenIn, TakenOnTheCard, TakenState};

/// The builds of the corpus, by the name of their file.
fn corpus() -> BTreeMap<String, Build> {
    let folder = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../inputs/builds");
    let files = std::fs::read_dir(folder)
        .unwrap()
        .map(|file| file.unwrap().path());
    files
        .filter(|path| {
            path.extension()
                .is_some_and(|extension| extension == "build")
        })
        .map(|path| {
            let name = path.file_name().unwrap().to_str().unwrap().to_owned();
            let build = Build::read(&std::fs::read_to_string(&path).unwrap()).unwrap();
            (name, build)
        })
        .collect()
}

/// The ids the files of the corpus write that the version doesn't have: the made-up id of a
/// fixture, and 27 ids of 0.5 that 1.0 removed.
const IDS_THE_VERSION_DOES_NOT_HAVE: [&str; 28] = [
    "AscendancyMercenary3Notable2_3_",
    "AscendancyRanger1Notable2_2",
    "AscendancyRanger3Notable8_1",
    "criticals21",
    "criticals22",
    "criticals24",
    "criticals30",
    "criticals52",
    "criticals53",
    "criticals54_",
    "criticals55_",
    "criticals56",
    "criticals57_",
    "criticals58",
    "criticals59",
    "criticals84",
    "criticals85",
    "criticals86",
    "not_a_real_passive_123",
    "slow_mitigation1",
    "slow_mitigation2",
    "slow_mitigation4_",
    "slow_mitigation7_",
    "spell_criticals12_",
    "spell_criticals15",
    "spell_criticals16",
    "weapon_swapping1",
    "weapon_swapping9",
];

/// The files of the corpus that write one of them.
const FILES_WITH_IDS_THE_VERSION_DOES_NOT_HAVE: [&str; 19] = [
    "companion-fixture-deadeye.build",
    "fubgun-ice-shot-deadeye-leveling-lvl-01-14.build",
    "fubgun-ice-shot-deadeye-leveling-lvl-31-41.build",
    "fubgun-ice-shot-deadeye-leveling-lvl-60.build",
    "maxroll-aer0-ice-shot-amazon.build",
    "maxroll-cptn-garbage-flameblast-gemling-mapping.build",
    "mobalytics-animeprincess-coc-comet-annotated.build",
    "mobalytics-animeprincess-coc-comet-basic.build",
    "mobalytics-animeprincess-coc-comet-endgame-mageblood.build",
    "mobalytics-fubgun-flameblast-endgame.build",
    "mobalytics-fubgun-flameblast-lvl-33-51.build",
    "mobalytics-fubgun-flameblast-lvl-52-swap.build",
    "mobalytics-fubgun-flameblast-lvl-53-68.build",
    "mobalytics-fubgun-flameblast-lvl-85.build",
    "mobalytics-fubgun-ice-shot-deadeye-early.build",
    "mobalytics-fubgun-ice-shot-deadeye-live-gear.build",
    "mobalytics-fubgun-ice-shot-deadeye-uber-endgame.build",
    "pob-twobyul-deadeye.build",
    "poe2-tools-fubgun-ice-shot-campaign.build",
];

/// Measured on 2026-12-12 at 1.0.0, on the 32 files of 2026-11-16, written for 0.5: the tree
/// draws for each build every passive its file writes that the version has, but nine passives
/// of the Pathfinder (`Ranger3`) a file of Mobalytics writes in a build it names a Deadeye
/// (`Ranger1`), which the game doesn't offer to the ascendancy the file names. The version
/// doesn't have the made-up id of a fixture, nor 27 ids of 0.5 that 1.0 removed, written by 19
/// files, the fixture among them: an option of a choice that became a passive of variants (« Point Blank » of the
/// Deadeye, an option of the Pathfinder and one of the Gemling Legionnaire), and passives of
/// clusters the tree drew again.
#[test]
#[ignore = "reads the corpus of inputs/builds"]
fn the_tree_draws_for_each_build_of_the_corpus_the_passives_of_the_version_it_writes_but_those_of_one_file()
 {
    let tree = tree_of_the_version();

    let mut known_ids_not_drawn_by_file = BTreeMap::new();
    let mut unknown_ids = BTreeSet::new();
    let mut files_with_unknown_ids = BTreeSet::new();
    let corpus = corpus();
    assert_eq!(corpus.len(), 32);
    for (file_name, build) in &corpus {
        let passives_written = build.passives.get().into_iter().flatten();
        let ids_written: BTreeSet<&str> = passives_written.map(Entry::id).collect();
        let drawn = tree.drawn_for(build);
        let ids_drawn: BTreeSet<&str> = drawn
            .passives
            .iter()
            .map(|passive| passive.tree_passive.id.as_str())
            .collect();
        let (known, unknown): (Vec<&str>, Vec<&str>) = ids_written
            .difference(&ids_drawn)
            .copied()
            .partition(|id| tree.passive(id).is_some());
        if !known.is_empty() {
            known_ids_not_drawn_by_file.insert(file_name.as_str(), known);
        }
        if !unknown.is_empty() {
            files_with_unknown_ids.insert(file_name.as_str());
            unknown_ids.extend(unknown);
        }
    }
    assert_eq!(
        known_ids_not_drawn_by_file,
        BTreeMap::from([(
            "mobalytics-fubgun-ice-shot-deadeye-live-gear.build",
            vec![
                "AscendancyRanger3Notable1_",
                "AscendancyRanger3Notable2",
                "AscendancyRanger3Notable8_Choice_",
                "AscendancyRanger3Notable9",
                "AscendancyRanger3Small3",
                "AscendancyRanger3Small4",
                "AscendancyRanger3Small8",
                "AscendancyRanger3Small9",
                "AscendancyRanger3Start",
            ]
        )])
    );
    assert_eq!(
        files_with_unknown_ids,
        BTreeSet::from(FILES_WITH_IDS_THE_VERSION_DOES_NOT_HAVE)
    );
    assert_eq!(unknown_ids, BTreeSet::from(IDS_THE_VERSION_DOES_NOT_HAVE));
}

/// The ids of the passives a build holds at a level that the tree draws for it, each with the
/// weapon sets its links are drawn in, from the reference of the core (`Build::at_level`).
fn held_and_drawn_at<'build>(
    build: &'build Build,
    ids_drawn: &BTreeSet<&str>,
    level: u32,
) -> BTreeMap<&'build str, TakenIn> {
    let mut sets_by_id = BTreeMap::<&str, BTreeSet<WeaponSet>>::new();
    for PassiveInSet { id, weapon_set } in build
        .at_level(level)
        .passives
        .into_iter()
        .map(|held| held.what)
    {
        if ids_drawn.contains(id) {
            sets_by_id.entry(id).or_default().insert(weapon_set);
        }
    }
    let taken_in = |sets: BTreeSet<WeaponSet>| match (
        sets.contains(&WeaponSet::Shared),
        sets.contains(&WeaponSet::First),
        sets.contains(&WeaponSet::Second),
    ) {
        (true, _, _) | (false, true, true) => TakenIn::BothSets,
        (false, true, false) => TakenIn::FirstSetAlone,
        _ => TakenIn::SecondSetAlone,
    };
    sets_by_id
        .into_iter()
        .map(|(id, sets)| (id, taken_in(sets)))
        .collect()
}

/// Checked on 2026-12-06 at 0.5.5, on the 32 files of 2026-11-16, against the reference of
/// the core at every level: the passives a build holds there that the tree draws, in their
/// weapon sets; new those the changes of the level take, read along the tree, so that its
/// rings and « New at N » agree; taken later those it holds after the level alone, in the sets
/// of the next level it holds them at; and no more points spent than passives held.
#[test]
#[ignore = "reads the corpus of inputs/builds"]
fn the_passives_of_each_build_of_the_corpus_at_each_level_are_those_it_holds_there() {
    let tree = tree_of_the_version();

    for (file_name, build) in &corpus() {
        let drawn = tree.drawn_for(build);
        let id_of =
            |drawn_place: DrawnPlace| drawn.passives[drawn_place.0].tree_passive.id.as_str();
        let ids_drawn: BTreeSet<&str> = (0..drawn.passives.len())
            .map(|place| id_of(DrawnPlace(place)))
            .collect();
        let held_at = |level: u32| held_and_drawn_at(build, &ids_drawn, level);
        let in_sets_at = |level: u32| -> BTreeSet<PassiveInSet<'_>> {
            let held = build.at_level(level).passives.into_iter();
            held.map(|held| held.what)
                .filter(|passive| ids_drawn.contains(passive.id))
                .collect()
        };
        for level in 1..=100 {
            let at_level = tree.at_level(build, level);
            let with_states = |states: &[TakenState]| -> BTreeMap<&str, TakenIn> {
                let passives = at_level.passives.iter();
                passives
                    .filter(|passive| states.contains(&passive.state))
                    .map(|passive| (id_of(passive.drawn_place), passive.weapon_sets))
                    .collect()
            };
            let context = format!("{file_name} at level {level}");
            let held = held_at(level);
            let taken = with_states(&[TakenState::Taken, TakenState::NewlyTaken]);
            assert_eq!(taken, held, "{context}");
            let newly_taken = with_states(&[TakenState::NewlyTaken]);
            assert_eq!(
                newly_taken.keys().copied().collect::<BTreeSet<_>>(),
                ids_taken_in_the_changes(&tree, build, level, &ids_drawn),
                "{context}"
            );
            // Each in the weapon sets of the first level after it that it is held at.
            let mut held_after = BTreeMap::new();
            for later in level + 1..=100 {
                for (id, sets) in held_at(later) {
                    if !held.contains_key(id) {
                        held_after.entry(id).or_insert(sets);
                    }
                }
            }
            assert_eq!(
                with_states(&[TakenState::TakenLater]),
                held_after,
                "{context}"
            );
            let points = at_level.points_spent;
            let points_spent =
                points.shared + points.first_set + points.second_set + points.ascendancy;
            let in_sets_held = u32::try_from(in_sets_at(level).len()).unwrap();
            assert!(points_spent <= in_sets_held, "{context}");
        }
    }
}

/// The passives of a level for the build of the corpus with the most passive entries (383, a
/// file of poe2.tools), read again from the file and the tree at each call rather than kept
/// between levels: measured on 2026-12-06 at 0.5.5, on the computer of the owner, 0.44 ms a
/// level unoptimised and 0.07 ms optimised (`--release`), against 16.7 ms a frame at 60
/// frames a second; on 2026-12-13 at 1.0, 0.5 ms and 0.08 ms, then 0.83 ms and 0.14 ms once
/// each passive is held since its card says it, its entries that follow one another one hold
/// (11a). Run it with `cargo test --release -p pathweaver-passive-tree well_under --
/// --ignored --nocapture`.
#[test]
#[ignore = "a measure; reads the corpus of inputs/builds"]
fn the_passives_of_a_level_are_read_in_well_under_a_frame_of_the_screen() {
    let tree = tree_of_the_version();

    let corpus = corpus();
    let (file_name, build) = corpus
        .iter()
        .max_by_key(|(_, build)| build.passive_takings().count())
        .unwrap();
    let start = std::time::Instant::now();
    for level in 1..=100 {
        std::hint::black_box(tree.at_level(build, level));
    }
    let per_level = start.elapsed() / 100;
    println!(
        "{file_name}: {} passive entries, {per_level:?} a level",
        build.passive_takings().count()
    );
}

/// Measured on 2026-12-06 at 0.5.5, on the 32 files of 2026-11-16: at every level, the card of
/// each passive a build takes at a level or another says what the tree draws of it, taken or
/// taken later, or nothing, and the level a passive taken is held since, by which the stats are
/// ordered, is the one its card says, none for a passive taken later (11a); in two files, a card
/// says a hold that starts before the first level of the first entry of the file that applies,
/// which the mock-up said (`js/tree-hover.js`), entries that follow one another or overlap taken
/// as one.
#[test]
#[ignore = "reads the corpus of inputs/builds"]
fn the_card_of_each_passive_of_the_corpus_says_what_the_tree_draws_of_it_at_every_level() {
    let tree = tree_of_the_version();

    let corpus = corpus();
    let mut files_with_a_hold_before_its_entry = BTreeSet::new();
    for (file_name, build) in &corpus {
        let drawn = tree.drawn_for(build);
        let ids_taken = build.ids_of_passives_taken();
        let places_taken = drawn
            .passives
            .iter()
            .enumerate()
            .filter(|(_, passive)| ids_taken.contains(passive.tree_passive.id.as_str()));
        for (place, passive) in places_taken {
            let drawn_place = DrawnPlace(place);
            let id = passive.tree_passive.id.as_str();
            for level in 1..=100 {
                let at_level = tree
                    .at_level(build, level)
                    .passives
                    .into_iter()
                    .find(|passive| passive.drawn_place == drawn_place)
                    .map(|passive| (passive.state, passive.held_since));
                let taken = tree
                    .passive_on_its_card(build, drawn_place, level)
                    .map(|card| card.taken);
                match (at_level, taken) {
                    (
                        Some((TakenState::Taken | TakenState::NewlyTaken, Some(held_since))),
                        Some(TakenOnTheCard::Since(since)),
                    ) if held_since == since => {
                        // The first entry of the file that applies, as the mock-up finds it.
                        let first_level_of_the_entry = build
                            .passive_takings()
                            .filter(|taking| taking.passive.id == id)
                            .map(|taking| taking.levels)
                            .find(|levels| levels.contains(level))
                            .map(LevelRange::first);
                        if first_level_of_the_entry.is_some_and(|first| since < first) {
                            files_with_a_hold_before_its_entry.insert(file_name.as_str());
                        }
                    }
                    (Some((TakenState::TakenLater, None)), Some(TakenOnTheCard::Later(_)))
                    | (None, None) => {}
                    (at_level, taken) => {
                        panic!(
                            "{file_name}, {id} at {level}: {at_level:?} drawn, {taken:?} on the card"
                        )
                    }
                }
            }
        }
    }
    assert_eq!(
        files_with_a_hold_before_its_entry,
        BTreeSet::from([
            "mobalytics-animeprincess-coc-comet-annotated.build",
            "poe2-tools-fubgun-ice-shot-campaign.build",
        ])
    );
}

/// Measured on 2026-12-06 at 0.5.5: the card of a passive, read on hover, for the build of the
/// corpus with the most passive entries (383, 3,936 passives drawn), 0.25 ms a card unoptimised
/// and 0.016 ms optimised (`--release`), against 16.7 ms a frame at 60 frames a second: no
/// cache; on 2026-12-13 at 1.0 (4,299 passives drawn), 0.68 ms and 0.1 ms, once the card reads
/// the holds of every passive of the level, by the rule of the tree (11a). Run it with
/// `cargo test --release -p pathweaver-passive-tree read_on_hover -- --ignored --nocapture`.
#[test]
#[ignore = "a measure; reads the corpus of inputs/builds"]
fn the_card_of_a_passive_is_read_on_hover_in_well_under_a_frame_of_the_screen() {
    let tree = tree_of_the_version();

    let corpus = corpus();
    let (file_name, build) = corpus
        .iter()
        .max_by_key(|(_, build)| build.passive_takings().count())
        .unwrap();
    let drawn_count = tree.drawn_for(build).passives.len();
    let start = std::time::Instant::now();
    for drawn_place in 0..drawn_count {
        std::hint::black_box(tree.passive_on_its_card(build, DrawnPlace(drawn_place), 50));
    }
    let per_card = start.elapsed() / u32::try_from(drawn_count).unwrap();
    println!(
        "{file_name}: {} passive entries, {drawn_count} passives drawn, {per_card:?} a card",
        build.passive_takings().count()
    );
}

/// Measured on 2026-12-12 at 1.0.0, on the 32 files of 2026-11-16, written for 0.5: the passives
/// the tree doesn't draw for a build, listed in its warnings, are those the drawing leaves out,
/// an entry each: nine passives of the Pathfinder a Deadeye of Mobalytics writes without levels,
/// and the 94 entries of the ids the version doesn't have (the test above), 93 of them of the ids
/// 1.0 removed.
#[test]
#[ignore = "reads the corpus of inputs/builds"]
fn the_passives_not_drawn_of_the_corpus_are_those_the_drawing_leaves_out() {
    let tree = tree_of_the_version();

    let mut known_not_drawn_by_file = BTreeMap::new();
    let mut unknown_ids = BTreeSet::new();
    let mut unknown_entry_count = 0;
    let corpus = corpus();
    for (file_name, build) in &corpus {
        assert_listed_when_not_drawn(&tree, build, file_name);
        let not_drawn = tree.passives_not_drawn(build);
        let (unknown, known): (Vec<&PassiveNotDrawn>, Vec<&PassiveNotDrawn>) = not_drawn
            .iter()
            .partition(|passive| passive.reason == NotDrawnReason::Unknown);
        unknown_entry_count += unknown.len();
        unknown_ids.extend(unknown.iter().map(|passive| passive.id));
        if !known.is_empty() {
            let reasons_and_levels: Vec<_> = known
                .iter()
                .map(|passive| {
                    let levels = (passive.levels.first(), passive.levels.last());
                    (passive.reason, levels)
                })
                .collect();
            known_not_drawn_by_file.insert(file_name.as_str(), reasons_and_levels);
        }
    }
    let of_the_pathfinder = (NotDrawnReason::OfAnotherAscendancy("Ranger3"), (1, 100));
    assert_eq!(
        known_not_drawn_by_file,
        BTreeMap::from([(
            "mobalytics-fubgun-ice-shot-deadeye-live-gear.build",
            vec![of_the_pathfinder; 9]
        )])
    );
    assert_eq!(unknown_ids, BTreeSet::from(IDS_THE_VERSION_DOES_NOT_HAVE));
    assert_eq!(unknown_entry_count, 94);
}

/// Measured on 2026-12-06 at 0.5.5, on the 32 files of 2026-11-16: the passives of an
/// ascendancy, a group of their own in the changes of a level, are taken at 12 levels of 4
/// files (nine of them one a level, at 74 to 82 of a file of Mobalytics), and raise the count of
/// changes of 3 of them, where they come beside passives of a weapon set; the markers are the
/// same along the tree as from the file alone.
#[test]
#[ignore = "reads the corpus of inputs/builds"]
fn the_passives_of_an_ascendancy_raise_the_count_of_three_levels_of_the_corpus() {
    let tree = tree_of_the_version();

    let mut levels_of_the_group_by_file = BTreeMap::new();
    let mut raised_levels_by_file = BTreeMap::new();
    let corpus = corpus();
    for (file_name, build) in &corpus {
        let along_the_tree = build.changing_levels(&tree);
        let without_the_tree = build.changing_levels(&WithoutTheTree);
        assert_eq!(
            along_the_tree.markers, without_the_tree.markers,
            "{file_name}"
        );
        assert_eq!(
            along_the_tree.change_counts.len(),
            without_the_tree.change_counts.len(),
            "{file_name}"
        );
        let counts = along_the_tree.change_counts.iter();
        let counts = counts.zip(&without_the_tree.change_counts);
        let raised_levels: Vec<u32> = counts
            .filter(|(along, without)| {
                assert_eq!(along.level, without.level, "{file_name}");
                along.change_count != without.change_count
            })
            .map(|(along, without)| {
                assert_eq!(along.change_count, without.change_count + 1, "{file_name}");
                along.level
            })
            .collect();
        if !raised_levels.is_empty() {
            raised_levels_by_file.insert(file_name.as_str(), raised_levels);
        }
        let takes_the_group = |change: &Change| {
            matches!(
                change,
                Change::PassivesTaken {
                    group: PassiveGroup::Ascendancy,
                    ..
                }
            )
        };
        let levels_of_the_group: Vec<u32> = build
            .changes_by_level(&tree)
            .iter()
            .filter(|level| level.changes.iter().any(takes_the_group))
            .map(|level| level.level)
            .collect();
        if !levels_of_the_group.is_empty() {
            levels_of_the_group_by_file.insert(file_name.as_str(), levels_of_the_group);
        }
    }
    assert_eq!(
        levels_of_the_group_by_file,
        BTreeMap::from([
            ("companion-fixture-deadeye.build", vec![41]),
            ("maxroll-aer0-ice-shot-amazon.build", vec![65]),
            (
                "mobalytics-animeprincess-coc-comet-annotated.build",
                (74..=82).collect()
            ),
            ("poe2-tools-fubgun-ice-shot-campaign.build", vec![60]),
        ])
    );
    assert_eq!(
        raised_levels_by_file,
        BTreeMap::from([
            ("companion-fixture-deadeye.build", vec![41]),
            ("maxroll-aer0-ice-shot-amazon.build", vec![65]),
            ("poe2-tools-fubgun-ice-shot-campaign.build", vec![60]),
        ])
    );
}
