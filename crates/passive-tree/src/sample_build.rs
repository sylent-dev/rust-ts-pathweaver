//! The passives of the sample build of the website (`web/static/sample.build`; `specs.md`,
//! Opening builds) on the tree of the version: the tests to read again when a new version of
//! the game renames or moves a passive, the sample mended along the new tree (the
//! `update-game-data` skill).

use std::collections::BTreeSet;

use pathweaver_build_file::{Build, Entry, WeaponSet};

use crate::fixtures::{ids_reached_from, tree_of_the_version};
use crate::{PassiveTree, TreeClass};

/// The sample build, read.
fn sample_build() -> Build {
    Build::read(include_str!("../../../web/static/sample.build")).unwrap()
}

/// The class of the sample: a build file names its ascendancy alone.
fn class_of<'tree>(tree: &'tree PassiveTree, sample: &Build) -> &'tree TreeClass {
    let ascendancy = sample.ascendancy.get().unwrap();
    let mut classes = tree.classes().values();
    classes
        .find(|class| class.ascendancies.contains_key(ascendancy))
        .unwrap()
}

/// The ids of the passives the sample holds at a level with one weapon set in hand: those of
/// both sets and those of that set.
fn ids_held(sample: &Build, level: u32, set_in_hand: WeaponSet) -> BTreeSet<&str> {
    let passives = sample.at_level(level).passives.into_iter();
    passives
        .map(|held| held.what)
        .filter(|passive| [WeaponSet::Shared, set_in_hand].contains(&passive.weapon_set))
        .map(|passive| passive.id)
        .collect()
}

#[test]
fn each_passive_of_the_sample_is_one_its_ascendancy_can_take() {
    let (tree, sample) = (tree_of_the_version(), sample_build());

    let passives_written = sample.passives.get().unwrap().iter();
    let passives_it_cannot_take: Vec<&str> = passives_written
        .map(Entry::id)
        .filter(|id| {
            // A passive the tree doesn't have, or of another ascendancy.
            tree.passive(id).is_none_or(|passive| {
                passive.ascendancy.is_some()
                    && passive.ascendancy.as_ref() != sample.ascendancy.get()
            })
        })
        .collect();
    assert_eq!(passives_it_cannot_take, Vec::<&str>::new());
}

#[test]
fn the_passives_of_the_sample_are_linked_to_the_start_of_its_class_at_every_level() {
    let (tree, sample) = (tree_of_the_version(), sample_build());
    let start = class_of(&tree, &sample).start.as_str();
    assert_eq!(start, "ranger596");

    // The start of a class is never taken: the walk goes from it through the passives held,
    // those of the ascendancy through its own start, which the tree links to that of the class.
    let passives_not_linked = |level: u32, set_in_hand: WeaponSet| -> Vec<&str> {
        let held = ids_held(&sample, level, set_in_hand);
        let reached = ids_reached_from(&tree, start, |id| held.contains(id));
        held.into_iter()
            .filter(|id| !reached.contains(id))
            .collect()
    };
    let levels = sample.covered_levels();
    assert_eq!((levels.first(), levels.last()), (1, 100));
    for level in levels.first()..=levels.last() {
        for set_in_hand in [WeaponSet::First, WeaponSet::Second] {
            assert_eq!(
                passives_not_linked(level, set_in_hand),
                Vec::<&str>::new(),
                "at level {level}, {set_in_hand:?}"
            );
        }
    }
}

#[test]
fn the_sample_holds_passives_at_every_stage_and_others_in_each_weapon_set() {
    let sample = sample_build();

    // What the walk above goes through, never nothing: the first passives at level 1; at 60
    // the ten of the campaign given back for ten others, with one more and two of the
    // ascendancy; and two passives of its own with each weapon set in hand.
    let count_held =
        |level: u32, set_in_hand: WeaponSet| ids_held(&sample, level, set_in_hand).len();
    assert_eq!(count_held(1, WeaponSet::First), 3);
    assert_eq!(count_held(59, WeaponSet::First), 67);
    assert_eq!(count_held(60, WeaponSet::First), 70);
    assert_eq!(count_held(100, WeaponSet::First), 99);
    assert_eq!(count_held(100, WeaponSet::Second), 99);
    assert_ne!(
        ids_held(&sample, 100, WeaponSet::First),
        ids_held(&sample, 100, WeaponSet::Second)
    );
}
