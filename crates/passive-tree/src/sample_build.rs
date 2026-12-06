//! The passives of the sample build of the website (`web/static/sample.build`; `specs.md`,
//! Opening builds) on the tree of the version: the tests to read again when a new version of
//! the game renames or moves a passive, the sample mended along the new tree (the
//! `update-game-data` skill).

use std::collections::BTreeSet;

use pathweaver_build_file::{Build, Entry, PassiveInSet, WeaponSet};

use crate::fixtures::{ids_reached_from, tree_of_the_version};
use crate::{ASCENDANCY_POINTS, PassiveTree, PointsSpent, TakenState, TreeClass};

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

    let is_of_another_ascendancy =
        |ascendancy: Option<&String>| ascendancy.is_some() && ascendancy != sample.ascendancy.get();
    let passives_written = sample.passives.get().unwrap().iter();
    let passives_it_cannot_take: Vec<&str> = passives_written
        .map(Entry::id)
        .filter(|id| {
            // A passive the tree doesn't have, of another ascendancy, or that the game offers
            // to another alone (those of the Oracle).
            tree.passive(id).is_none_or(|passive| {
                let condition = passive.unlocked_by.as_ref();
                is_of_another_ascendancy(passive.ascendancy.as_ref())
                    || is_of_another_ascendancy(
                        condition.and_then(|condition| condition.ascendancy.as_ref()),
                    )
            })
        })
        .collect();
    assert_eq!(passives_it_cannot_take, Vec::<&str>::new());
}

#[test]
fn the_tree_draws_every_passive_of_the_sample_for_it() {
    let (tree, sample) = (tree_of_the_version(), sample_build());

    let passives_written = sample.passives.get().unwrap().iter();
    let ids_written: BTreeSet<&str> = passives_written.map(Entry::id).collect();
    let drawn = tree.drawn_for_a_build(sample.ascendancy.get().map(String::as_str), &ids_written);
    let ids_drawn: BTreeSet<&str> = drawn
        .passives
        .iter()
        .map(|passive| passive.tree_passive.id.as_str())
        .collect();
    assert_eq!(
        ids_written.difference(&ids_drawn).collect::<Vec<_>>(),
        Vec::<&&str>::new()
    );
    // The passives and the links of the Deadeye, none of the sample being without a link.
    assert_eq!((drawn.passives.len(), drawn.links.len()), (3_936, 4_570));
}

#[test]
fn the_passives_of_the_sample_are_linked_to_the_start_of_its_class_at_every_level() {
    let (tree, sample) = (tree_of_the_version(), sample_build());
    let start = class_of(&tree, &sample).start.as_str();
    assert_eq!(start, "ranger596");

    // The walk goes from the start of the class, which the sample doesn't name, through the
    // passives held: those of the ascendancy through its own start, which the sample names and
    // the tree links to that of the class.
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
fn the_sample_gives_ten_passives_back_at_its_respec_and_takes_two_in_each_weapon_set() {
    let sample = sample_build();
    let held = |level: u32, set_in_hand: WeaponSet| ids_held(&sample, level, set_in_hand);

    // What the walk above goes through, from the first passive, at level 2: never nothing.
    assert_eq!(held(2, WeaponSet::First).len(), 1);
    assert_eq!(held(100, WeaponSet::First).len(), 99);
    assert_eq!(held(100, WeaponSet::Second).len(), 99);
    // The respec of 60 (`specs.md`, The sample build): the ten passives of the campaign given
    // back for ten others, beside the passive of the level and two of the Deadeye.
    let (before_the_respec, after_it) = (held(59, WeaponSet::First), held(60, WeaponSet::First));
    assert_eq!(before_the_respec.difference(&after_it).count(), 10);
    assert_eq!(after_it.difference(&before_the_respec).count(), 13);
    let (with_set_i, with_set_ii) = (held(100, WeaponSet::First), held(100, WeaponSet::Second));
    assert_eq!(with_set_i.difference(&with_set_ii).count(), 2);
    assert_eq!(with_set_ii.difference(&with_set_i).count(), 2);
}

#[test]
fn the_sample_holds_no_more_passives_than_the_levels_of_a_character_give_points() {
    let (tree, sample) = (tree_of_the_version(), sample_build());

    // No passive at level 1, in either weapon set, then one point at each level from 2
    // (`specs.md`, The sample build): the points of the quests aren't counted, nor the passives
    // they pay for, those of the ascendancy and of a weapon set.
    assert_eq!(sample.at_level(1).passives.len(), 0);
    let passives_paid_by_levels = |level: u32| {
        let passives = sample.at_level(level).passives.into_iter();
        passives
            .map(|held| held.what)
            .filter(|passive| passive.weapon_set == WeaponSet::Shared)
            .filter(|passive| {
                let passive_of_the_tree = tree.passive(passive.id).unwrap();
                passive_of_the_tree.ascendancy.is_none()
            })
            .count()
    };
    let passives_paid_at_each_level: Vec<usize> = (1..=100).map(passives_paid_by_levels).collect();
    let points_given_at_each_level = 0..100;
    let levels_with_too_many_passives: Vec<usize> = points_given_at_each_level
        .zip(&passives_paid_at_each_level)
        .filter(|(points_given, passives_paid)| *passives_paid > points_given)
        .map(|(points_given, _)| points_given + 1)
        .collect();
    assert_eq!(levels_with_too_many_passives, Vec::<usize>::new());
    // The sample as it is written: every point of its levels spent up to its last passive,
    // taken at 88, the respec of 60 giving back as many as it takes.
    let every_point_spent_up_to_88: Vec<usize> = (0..=87).chain([87; 12]).collect();
    assert_eq!(passives_paid_at_each_level, every_point_spent_up_to_88);
}

#[test]
fn the_passives_of_the_sample_at_each_level_are_those_it_holds_there_new_where_they_start() {
    let (tree, sample) = (tree_of_the_version(), sample_build());
    let drawn = tree.drawn_for(&sample);
    let ids_held = |level: u32| -> BTreeSet<PassiveInSet<'_>> {
        let passives = sample.at_level(level).passives.into_iter();
        passives.map(|held| held.what).collect()
    };

    // The reference of the core (`Build::at_level`), at every level, compared by id.
    for level in 1..=100 {
        let at_level = tree.at_level(&sample, level).passives;
        let id_of = |drawn_place: usize| drawn.passives[drawn_place].tree_passive.id.as_str();
        let ids_with = |states: &[TakenState]| -> BTreeSet<&str> {
            let passives = at_level.iter();
            let with_states = passives.filter(|passive| states.contains(&passive.state));
            with_states
                .map(|passive| id_of(passive.drawn_place))
                .collect()
        };
        let held = ids_held(level);
        let held_ids: BTreeSet<&str> = held.iter().map(|passive| passive.id).collect();
        assert_eq!(
            ids_with(&[TakenState::Taken, TakenState::NewlyTaken]),
            held_ids,
            "at level {level}"
        );
        let started_here: BTreeSet<&str> = if level == 1 {
            BTreeSet::new()
        } else {
            held.difference(&ids_held(level - 1))
                .map(|passive| passive.id)
                .collect()
        };
        assert_eq!(
            ids_with(&[TakenState::NewlyTaken]),
            started_here,
            "at level {level}"
        );
        let held_after: BTreeSet<&str> = (level + 1..=100)
            .flat_map(ids_held)
            .map(|passive| passive.id)
            .filter(|id| !held_ids.contains(id))
            .collect();
        assert_eq!(
            ids_with(&[TakenState::TakenLater]),
            held_after,
            "at level {level}"
        );
    }
    // One passive a level from 2, the respec of 60 taking thirteen.
    let newly_taken_at = |level: u32| {
        let passives = tree.at_level(&sample, level).passives.into_iter();
        passives
            .filter(|passive| passive.state == TakenState::NewlyTaken)
            .count()
    };
    assert_eq!([2, 59, 60, 88, 89].map(newly_taken_at), [1, 1, 13, 1, 0]);
}

#[test]
fn the_sample_spends_every_point_of_its_ascendancy_and_two_in_each_weapon_set() {
    let (tree, sample) = (tree_of_the_version(), sample_build());
    let points_at = |level: u32| tree.at_level(&sample, level).points_spent;

    // A point a level from 2, as `the_sample_holds_no_more_passives_than…` counts them; its
    // Deadeye, its start and the option « Point Blank » costing none, two at each trial.
    assert_eq!(points_at(1), PointsSpent::default());
    assert_eq!(
        points_at(30),
        PointsSpent {
            shared: 29,
            ascendancy: 2,
            ..PointsSpent::default()
        }
    );
    assert_eq!(
        points_at(71),
        PointsSpent {
            shared: 70,
            first_set: 2,
            second_set: 0,
            ascendancy: 6,
        }
    );
    assert_eq!(
        points_at(100),
        PointsSpent {
            shared: 87,
            first_set: 2,
            second_set: 2,
            ascendancy: ASCENDANCY_POINTS,
        }
    );
}
