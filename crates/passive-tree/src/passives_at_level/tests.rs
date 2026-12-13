use pathweaver_build_file::Build;
use serde_json::{Value, json};

use crate::fixtures::{
    druid_tree_with_a_choice_of_the_oracle, druid_tree_with_a_choice_of_the_oracle_file,
    oracle_taking,
};
use crate::{PassiveAtLevel, PassiveTree, PointsSpent, TakenIn, TakenState};

/// The passives of a build at a level, each by its id, its state and its weapon sets.
fn passives_at(
    tree: &PassiveTree,
    build: &Build,
    level: u32,
) -> Vec<(String, TakenState, TakenIn)> {
    let drawn = tree.drawn_for(build);
    let passives = tree.at_level(build, level).passives.into_iter();
    passives
        .map(
            |PassiveAtLevel {
                 drawn_place,
                 state,
                 weapon_sets,
                 ..
             }| {
                let passive = drawn.passives[drawn_place.0].tree_passive;
                (passive.id.clone(), state, weapon_sets)
            },
        )
        .collect()
}

/// A passive at a level, by its id, its state and its weapon sets.
fn at(id: &str, state: TakenState, weapon_sets: TakenIn) -> (String, TakenState, TakenIn) {
    (id.to_owned(), state, weapon_sets)
}

/// The level each passive of a build at a level is held since, by its id; none for a passive
/// taken later.
fn held_since_at(tree: &PassiveTree, build: &Build, level: u32) -> Vec<(String, Option<u32>)> {
    let drawn = tree.drawn_for(build);
    let passives = tree.at_level(build, level).passives.into_iter();
    passives
        .map(|passive| {
            let tree_passive = drawn.passives[passive.drawn_place.0].tree_passive;
            (tree_passive.id.clone(), passive.held_since)
        })
        .collect()
}

/// A passive by its id and the level it is held since.
fn since(id: &str, level: u32) -> (String, Option<u32>) {
    (id.to_owned(), Some(level))
}

/// A passive taken later, by its id.
fn later(id: &str) -> (String, Option<u32>) {
    (id.to_owned(), None)
}

use TakenIn::{BothSets, FirstSetAlone, SecondSetAlone};
use TakenState::{NewlyTaken, Taken, TakenLater};

#[test]
fn a_passive_is_taken_new_at_its_first_level_then_taken_and_taken_later_before() {
    let tree = druid_tree_with_a_choice_of_the_oracle();
    let build = oracle_taking(&json!([
        "bears1",
        {"id": "bears2", "level_interval": [10, 100]},
        {"id": "bears3", "level_interval": [10, 20]},
        {"id": "bears4", "level_interval": [30, 40]}
    ]));

    assert_eq!(
        passives_at(&tree, &build, 9),
        [
            at("bears1", Taken, BothSets),
            at("bears2", TakenLater, BothSets),
            at("bears3", TakenLater, BothSets),
            at("bears4", TakenLater, BothSets),
        ]
    );
    assert_eq!(
        passives_at(&tree, &build, 10),
        [
            at("bears1", Taken, BothSets),
            at("bears2", NewlyTaken, BothSets),
            at("bears3", NewlyTaken, BothSets),
            at("bears4", TakenLater, BothSets),
        ]
    );
    // Given back at 21, `bears3` is dimmed, taken neither at the level nor after it.
    assert_eq!(
        passives_at(&tree, &build, 21),
        [
            at("bears1", Taken, BothSets),
            at("bears2", Taken, BothSets),
            at("bears4", TakenLater, BothSets),
        ]
    );
}

#[test]
fn nothing_is_new_at_the_lowest_level_a_build_covers_nor_in_a_snapshot() {
    let tree = druid_tree_with_a_choice_of_the_oracle();
    let guide_of_the_maps = oracle_taking(&json!([
        {"id": "bears1", "level_interval": [65, 100]},
        {"id": "bears2", "level_interval": [70, 100]}
    ]));
    let snapshot = oracle_taking(&json!(["bears1", "bears2"]));

    assert_eq!(
        passives_at(&tree, &guide_of_the_maps, 65),
        [
            at("bears1", Taken, BothSets),
            at("bears2", TakenLater, BothSets)
        ]
    );
    assert_eq!(
        passives_at(&tree, &guide_of_the_maps, 70)[1],
        at("bears2", NewlyTaken, BothSets)
    );
    for level in [1, 2, 100] {
        assert_eq!(
            passives_at(&tree, &snapshot, level),
            [at("bears1", Taken, BothSets), at("bears2", Taken, BothSets)]
        );
    }
}

#[test]
fn a_passive_is_of_the_weapon_sets_it_is_taken_in_at_the_level_or_after_it() {
    let tree = druid_tree_with_a_choice_of_the_oracle();
    let build = oracle_taking(&json!([
        {"id": "bears1", "weapon_set": 1},
        {"id": "bears2", "weapon_set": 2},
        {"id": "bears3", "weapon_set": 1},
        {"id": "bears3", "weapon_set": 2},
        {"id": "bears4", "weapon_set": 1, "level_interval": [1, 20]},
        {"id": "bears4", "weapon_set": 2, "level_interval": [30, 100]}
    ]));

    // Taken in both sets alike, `bears3` is drawn as a shared passive; `bears4`, taken in set
    // I then in set II, is of the set it is taken in at the level, or at the next level it is
    // taken at.
    assert_eq!(
        passives_at(&tree, &build, 10),
        [
            at("bears1", Taken, FirstSetAlone),
            at("bears2", Taken, SecondSetAlone),
            at("bears3", Taken, BothSets),
            at("bears4", Taken, FirstSetAlone),
        ]
    );
    assert_eq!(
        passives_at(&tree, &build, 25)[3],
        at("bears4", TakenLater, SecondSetAlone)
    );
    assert_eq!(
        passives_at(&tree, &build, 30)[3],
        at("bears4", NewlyTaken, SecondSetAlone)
    );
}

#[test]
fn a_passive_taken_in_another_weapon_set_than_at_the_level_before_is_new() {
    let tree = druid_tree_with_a_choice_of_the_oracle();
    let build = oracle_taking(&json!([
        {"id": "bears1", "level_interval": [1, 100]},
        {"id": "bears1", "weapon_set": 1, "level_interval": [10, 100]},
        {"id": "bears2", "weapon_set": 1, "level_interval": [1, 9]},
        {"id": "bears2", "weapon_set": 1, "level_interval": [10, 100]}
    ]));

    // `bears1`, shared, is taken in set I too from 10: a change of set I. `bears2`, written
    // again at 10 as it was, isn't new.
    assert_eq!(
        passives_at(&tree, &build, 10),
        [
            at("bears1", NewlyTaken, BothSets),
            at("bears2", Taken, FirstSetAlone)
        ]
    );
}

#[test]
fn the_passives_the_tree_does_not_draw_for_the_build_are_not_listed() {
    let tree = druid_tree_with_a_choice_of_the_oracle();
    let build = oracle_taking(&json!([
        "AscendancyDruid1Small1",
        "oracle1",
        "anoint1",
        "made_up_passive_id"
    ]));
    let shaman = Build::read(
        &json!({"name": "A Shaman", "ascendancy": "Druid2", "passives": [
            "AscendancyDruid1Small1",
            "oracle1",
            "bears1"
        ]})
        .to_string(),
    )
    .unwrap();

    // Those of its ascendancy and those the game offers to it alone, and the one without a
    // link it takes; not the id the tree doesn't have.
    assert_eq!(
        passives_at(&tree, &build, 50),
        [
            at("AscendancyDruid1Small1", Taken, BothSets),
            at("anoint1", Taken, BothSets),
            at("oracle1", Taken, BothSets),
        ]
    );
    // Those of the Oracle in a build of the Shaman.
    assert_eq!(
        passives_at(&tree, &shaman, 50),
        [at("bears1", Taken, BothSets)]
    );
}

/// The points a build of the Oracle that takes these passives has spent at a level.
fn points_at(passives: &Value, level: u32) -> PointsSpent {
    druid_tree_with_a_choice_of_the_oracle()
        .at_level(&oracle_taking(passives), level)
        .points_spent
}

#[test]
fn a_build_spends_a_point_on_each_passive_it_has_taken_shared_or_in_each_weapon_set_alone() {
    let passives = json!([
        "start",
        "bears1",
        {"id": "bears2", "weapon_set": 1},
        {"id": "bears3", "weapon_set": 2},
        {"id": "bears4", "weapon_set": 1},
        {"id": "bears4", "weapon_set": 2},
        {"id": "oracle1", "weapon_set": 0},
        {"id": "oracle1", "weapon_set": 1},
        {"id": "anoint1", "level_interval": [10, 20]}
    ]);

    // The start costs none; `bears4`, taken in each set alone, a point in each; `oracle1`,
    // shared and of set I, a point shared.
    let at_level_5 = PointsSpent {
        shared: 2,
        first_set: 2,
        second_set: 2,
        ascendancy: 0,
    };
    assert_eq!(points_at(&passives, 5), at_level_5);
    assert_eq!(
        points_at(&passives, 15),
        PointsSpent {
            shared: 3,
            ..at_level_5
        }
    );
    // Given back at 21.
    assert_eq!(points_at(&passives, 21), at_level_5);
}

#[test]
fn a_passive_of_the_ascendancy_costs_a_point_of_the_ascendancy_but_its_start_and_an_option() {
    let passives = json!([
        "AscendancyDruid1Start",
        {"id": "AscendancyDruid1Small1", "weapon_set": 1},
        "AscendancyDruid1Choice",
        "AscendancyDruid1Option"
    ]);

    assert_eq!(
        points_at(&passives, 50),
        PointsSpent {
            ascendancy: 2,
            ..PointsSpent::default()
        }
    );
}

#[test]
fn the_points_of_the_ascendancy_are_counted_past_those_a_character_has() {
    // Nine passives of the ascendancy, one more than a character has: nine points, as written.
    let mut file = druid_tree_with_a_choice_of_the_oracle_file();
    let ids: Vec<String> = (1..=9)
        .map(|n| format!("AscendancyDruid1Extra{n}"))
        .collect();
    for id in &ids {
        file["passives"][id] = json!({"x": 0, "y": 0, "kind": "small", "ascendancy": "Druid1"});
        let link = json!({"from": "AscendancyDruid1Start", "to": id});
        file["links"].as_array_mut().unwrap().push(link);
    }
    let tree = PassiveTree::read(&file.to_string()).unwrap();
    let build = oracle_taking(&json!(ids));
    assert_eq!(tree.at_level(&build, 50).points_spent.ascendancy, 9);
}

#[test]
fn a_passive_the_tree_does_not_draw_for_the_build_costs_no_point() {
    let passives = json!(["AscendancyDruid2Small1", "made_up_passive_id", "bears1"]);

    assert_eq!(
        points_at(&passives, 50),
        PointsSpent {
            shared: 1,
            ..PointsSpent::default()
        }
    );
}

#[test]
fn a_passive_taken_later_is_of_the_weapon_sets_of_its_next_taking_alone() {
    let tree = druid_tree_with_a_choice_of_the_oracle();
    let build = oracle_taking(&json!([
        {"id": "bears1", "weapon_set": 2, "level_interval": [50, 100]},
        {"id": "bears1", "weapon_set": 1, "level_interval": [30, 40]},
        {"id": "bears2", "weapon_set": 1, "level_interval": [30, 100]},
        {"id": "bears2", "weapon_set": 2, "level_interval": [30, 100]}
    ]));

    // `bears1`, taken in set I at 30 and in set II at 50, whatever the order of its entries:
    // of set I until 30, then of set II once set I is given back at 41. `bears2`, taken in both
    // sets at 30, of both.
    assert_eq!(
        passives_at(&tree, &build, 10),
        [
            at("bears1", TakenLater, FirstSetAlone),
            at("bears2", TakenLater, BothSets)
        ]
    );
    assert_eq!(
        passives_at(&tree, &build, 45)[0],
        at("bears1", TakenLater, SecondSetAlone)
    );
}

#[test]
fn a_passive_that_gives_a_weapon_set_back_and_keeps_another_is_not_new() {
    let tree = druid_tree_with_a_choice_of_the_oracle();
    let build = oracle_taking(&json!([
        {"id": "bears1", "level_interval": [1, 100]},
        {"id": "bears1", "weapon_set": 1, "level_interval": [1, 9]},
        {"id": "bears2", "weapon_set": 1, "level_interval": [1, 100]},
        {"id": "bears2", "weapon_set": 2, "level_interval": [1, 9]}
    ]));

    // Set I given back at 10, `bears1` stays shared, and `bears2` keeps set I: nothing starts.
    assert_eq!(
        passives_at(&tree, &build, 10),
        [
            at("bears1", Taken, BothSets),
            at("bears2", Taken, FirstSetAlone)
        ]
    );
}

#[test]
fn a_passive_of_the_ascendancy_is_new_only_when_it_was_held_in_no_weapon_set() {
    let tree = druid_tree_with_a_choice_of_the_oracle();
    let build = oracle_taking(&json!([
        {"id": "AscendancyDruid1Small1", "weapon_set": 1, "level_interval": [10, 100]},
        {"id": "AscendancyDruid1Small1", "weapon_set": 2, "level_interval": [20, 100]},
        {"id": "AscendancyDruid1Choice", "level_interval": [1, 29]},
        {"id": "AscendancyDruid1Choice", "weapon_set": 1, "level_interval": [30, 100]},
        {"id": "bears1", "weapon_set": 1, "level_interval": [10, 100]},
        {"id": "bears1", "weapon_set": 2, "level_interval": [20, 100]}
    ]));

    // One thing whatever its sets, as its changes say (`changes.rs`): a passive of the
    // ascendancy is new where the build starts to hold it, not where it starts to hold it in
    // another set too, nor where it moves from a set to another. A passive of every build, its
    // nearest neighbour, is new in each set it starts to be taken in.
    assert_eq!(
        passives_at(&tree, &build, 10),
        [
            at("AscendancyDruid1Choice", Taken, BothSets),
            at("AscendancyDruid1Small1", NewlyTaken, FirstSetAlone),
            at("bears1", NewlyTaken, FirstSetAlone),
        ]
    );
    assert_eq!(
        passives_at(&tree, &build, 20),
        [
            at("AscendancyDruid1Choice", Taken, BothSets),
            at("AscendancyDruid1Small1", Taken, BothSets),
            at("bears1", NewlyTaken, BothSets),
        ]
    );
    assert_eq!(
        passives_at(&tree, &build, 30)[0],
        at("AscendancyDruid1Choice", Taken, FirstSetAlone)
    );
}

#[test]
fn a_passive_is_held_since_the_first_level_of_its_entry_and_since_none_while_taken_later() {
    let tree = druid_tree_with_a_choice_of_the_oracle();
    let build = oracle_taking(&json!([
        "bears1",
        {"id": "bears2", "level_interval": [10, 100]},
        {"id": "bears3", "level_interval": [10, 20]},
        {"id": "bears3", "level_interval": [40, 100]}
    ]));

    // Written without levels, `bears1` is held from the lowest level; `bears3`, given back at
    // 21, is taken later from 40, then held since 40.
    assert_eq!(
        held_since_at(&tree, &build, 15),
        [since("bears1", 1), since("bears2", 10), since("bears3", 10)]
    );
    assert_eq!(
        held_since_at(&tree, &build, 30),
        [since("bears1", 1), since("bears2", 10), later("bears3")]
    );
    assert_eq!(
        held_since_at(&tree, &build, 50),
        [since("bears1", 1), since("bears2", 10), since("bears3", 40)]
    );
    assert_eq!(
        held_since_at(&tree, &build, 5),
        [since("bears1", 1), later("bears2"), later("bears3")]
    );
}

#[test]
fn a_passive_written_in_entries_that_follow_one_another_is_held_since_the_first() {
    let tree = druid_tree_with_a_choice_of_the_oracle();
    let build = oracle_taking(&json!([
        {"id": "bears1", "level_interval": [10, 20]},
        {"id": "bears1", "level_interval": [21, 100]},
        {"id": "bears2", "level_interval": [10, 20]},
        {"id": "bears2", "level_interval": [22, 100]}
    ]));

    // As its card says it: `bears1` without a break since 10; `bears2`, given back at 21, since
    // 22, its nearest wrong neighbour.
    assert_eq!(
        held_since_at(&tree, &build, 50),
        [since("bears1", 10), since("bears2", 22)]
    );
}

#[test]
fn a_passive_gone_from_one_weapon_set_to_the_other_is_held_since_the_set_it_is_in_has_it() {
    let tree = druid_tree_with_a_choice_of_the_oracle();
    let build = oracle_taking(&json!([
        {"id": "bears1", "weapon_set": 1, "level_interval": [10, 30]},
        {"id": "bears1", "weapon_set": 2, "level_interval": [31, 100]}
    ]));

    // As its card says it: set I gave it back at 31, set II holds it since then.
    assert_eq!(held_since_at(&tree, &build, 50), [since("bears1", 31)]);
}

#[test]
fn a_passive_held_by_entries_of_several_sets_is_held_since_the_first_of_them_without_a_break() {
    let tree = druid_tree_with_a_choice_of_the_oracle();
    let build = oracle_taking(&json!([
        {"id": "bears1", "level_interval": [10, 100]},
        {"id": "bears1", "weapon_set": 2, "level_interval": [5, 50]},
        {"id": "bears2", "weapon_set": 1, "level_interval": [60, 100]},
        {"id": "bears2", "weapon_set": 2, "level_interval": [30, 100]}
    ]));

    // `bears1`, held in set II from 5 and shared from 10, whatever its weapon set: since 5
    // without a break, set II giving it back at 51 when the shared entry holds it still.
    // `bears2`, taken later at 20, held in set II from 30, then since 30 when set I takes it too at
    // 60.
    assert_eq!(
        held_since_at(&tree, &build, 20),
        [since("bears1", 5), later("bears2")]
    );
    assert_eq!(
        held_since_at(&tree, &build, 70),
        [since("bears1", 5), since("bears2", 30)]
    );
}
