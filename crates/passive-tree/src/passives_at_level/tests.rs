use pathweaver_build_file::Build;
use serde_json::{Value, json};

use crate::{PassiveAtLevel, PassiveTree, TakenIn, TakenState};

/// A tree of the Druid: its start, four passives of every class in a row, its Oracle (`Druid1`)
/// with a passive of its own, a passive the game offers to the Oracle alone, and a passive
/// without a link.
fn druid_tree() -> PassiveTree {
    let small = |ascendancy: Option<&str>| {
        let mut passive = json!({"x": 0, "y": 0, "kind": "small"});
        if let Some(ascendancy) = ascendancy {
            passive["ascendancy"] = json!(ascendancy);
        }
        passive
    };
    let file = json!({
        "passives": {
            "start": {"x": 0, "y": 0, "kind": "classStart"},
            "bears1": small(None),
            "bears2": small(None),
            "bears3": small(None),
            "bears4": small(None),
            "AscendancyDruid1Small1": small(Some("Druid1")),
            "oracle1": {
                "x": 0, "y": 0, "kind": "small",
                "unlockedBy": {"ascendancy": "Druid1", "passives": []}
            },
            "anoint1": {"x": 0, "y": 0, "kind": "notable"}
        },
        "links": [
            {"from": "start", "to": "bears1"},
            {"from": "bears1", "to": "bears2"},
            {"from": "bears2", "to": "bears3"},
            {"from": "bears3", "to": "bears4"},
            {"from": "bears4", "to": "oracle1"},
            {"from": "start", "to": "AscendancyDruid1Small1"}
        ],
        "classes": {"Druid": {"start": "start", "ascendancies": {"Druid1": {}, "Druid2": {}}}}
    });
    PassiveTree::read(&file.to_string()).unwrap()
}

/// A build of the Oracle that takes these passives.
fn oracle_taking(passives: &Value) -> Build {
    let build = json!({"name": "An Oracle", "ascendancy": "Druid1", "passives": passives});
    Build::read(&build.to_string()).unwrap()
}

/// The passives of a build at a level, each by its id, its state and its weapon sets.
fn passives_at(
    tree: &PassiveTree,
    build: &Build,
    level: u32,
) -> Vec<(String, TakenState, TakenIn)> {
    let drawn = tree.drawn_for(build);
    let passives = tree.passives_at_level(build, level).into_iter();
    passives
        .map(
            |PassiveAtLevel {
                 drawn_place,
                 state,
                 weapon_sets,
             }| {
                let passive = drawn.passives[drawn_place].tree_passive;
                (passive.id.clone(), state, weapon_sets)
            },
        )
        .collect()
}

/// A passive at a level, by its id, its state and its weapon sets.
fn at(id: &str, state: TakenState, weapon_sets: TakenIn) -> (String, TakenState, TakenIn) {
    (id.to_owned(), state, weapon_sets)
}

use TakenIn::{BothSets, FirstSetAlone, SecondSetAlone};
use TakenState::{NewlyTaken, Taken, TakenLater};

#[test]
fn a_passive_is_taken_new_at_its_first_level_then_taken_and_taken_later_before() {
    let tree = druid_tree();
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
    let tree = druid_tree();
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
    let tree = druid_tree();
    let build = oracle_taking(&json!([
        {"id": "bears1", "weapon_set": 1},
        {"id": "bears2", "weapon_set": 2},
        {"id": "bears3", "weapon_set": 1},
        {"id": "bears3", "weapon_set": 2},
        {"id": "bears4", "weapon_set": 1, "level_interval": [1, 20]},
        {"id": "bears4", "weapon_set": 2, "level_interval": [30, 100]}
    ]));

    // Taken in both sets alike, `bears3` is drawn as a shared passive; `bears4`, taken in set
    // I then in set II, is of the set it is taken in at the level, or of the next.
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
    let tree = druid_tree();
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
    let tree = druid_tree();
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
