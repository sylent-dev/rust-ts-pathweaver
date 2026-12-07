use pathweaver_build_file::Build;
use serde_json::{Value, json};

use crate::{DrawnPlace, PassiveTree, TakenOnTheCard};

/// A tree of the Druid: its start, three small passives in a row, and a small passive of its
/// Oracle (`Druid1`).
fn druid_tree() -> PassiveTree {
    let small = json!({"x": 0, "y": 0, "kind": "small"});
    let tree = json!({
        "passives": {
            "start": {"x": 0, "y": 0, "kind": "classStart"},
            "bears1": small,
            "bears2": small,
            "bears3": small,
            "AscendancyDruid1Small1": {"x": 0, "y": 0, "kind": "small", "ascendancy": "Druid1"}
        },
        "links": [
            {"from": "start", "to": "bears1"},
            {"from": "bears1", "to": "bears2"},
            {"from": "bears2", "to": "bears3"},
            {"from": "start", "to": "AscendancyDruid1Small1"}
        ],
        "classes": {"Druid": {"start": "start", "ascendancies": {"Druid1": {}}}}
    });
    PassiveTree::read(&tree.to_string()).unwrap()
}

/// A build of the Oracle that takes these passives.
fn oracle_taking(passives: &Value) -> Build {
    let build = json!({"name": "An Oracle", "ascendancy": "Druid1", "passives": passives});
    Build::read(&build.to_string()).unwrap()
}

/// What the card of the passive of this id says of the build at a level: when it is taken, and
/// the notes of its author; none for a passive not taken.
fn card_of(
    tree: &PassiveTree,
    build: &Build,
    id: &str,
    level: u32,
) -> Option<(TakenOnTheCard, Vec<String>)> {
    let drawn = tree.drawn_for(build);
    let drawn_place = drawn
        .passives
        .iter()
        .position(|passive| passive.tree_passive.id == id)
        .map(DrawnPlace)
        .unwrap();
    let card = tree.passive_on_its_card(build, drawn_place, level)?;
    Some((card.taken, card.notes.iter().map(str::to_owned).collect()))
}

/// What a card says: when the passive is taken, and these notes.
fn says(taken: TakenOnTheCard, notes: &[&str]) -> (TakenOnTheCard, Vec<String>) {
    (taken, notes.iter().map(|&note| note.to_owned()).collect())
}

use TakenOnTheCard::{Later, Since};

#[test]
fn a_passive_taken_is_held_since_the_first_level_of_its_entries_without_a_break_with_their_notes() {
    let tree = druid_tree();
    let build = oracle_taking(&json!([
        {"id": "bears1", "level_interval": [10, 30], "additional_text": "early"},
        {"id": "bears1", "level_interval": [31, 60], "weapon_set": 1, "additional_text": "on the bow"},
        {"id": "bears1", "level_interval": [50, 60], "weapon_set": 2},
        {"id": "bears1", "level_interval": [70, 80], "additional_text": "again"}
    ]));

    assert_eq!(
        card_of(&tree, &build, "bears1", 20),
        Some(says(Since(10), &["early"]))
    );
    assert_eq!(
        card_of(&tree, &build, "bears1", 55),
        Some(says(Since(10), &["on the bow"]))
    );
    // One level apart, a hold of its own.
    assert_eq!(
        card_of(&tree, &build, "bears1", 75),
        Some(says(Since(70), &["again"]))
    );
}

#[test]
fn a_passive_taken_later_is_taken_at_its_next_level_with_the_notes_of_the_entries_that_start_there()
{
    let tree = druid_tree();
    // The entries of 45 and 30 later in the file than one that starts after them.
    let build = oracle_taking(&json!([
        {"id": "bears2", "level_interval": [70, 80], "additional_text": "last"},
        {"id": "bears2", "level_interval": [45, 60], "additional_text": "not yet"},
        {"id": "bears2", "level_interval": [30, 40], "weapon_set": 1, "additional_text": "first"},
        {"id": "bears2", "level_interval": [30, 50], "weapon_set": 2, "additional_text": "second"}
    ]));

    assert_eq!(
        card_of(&tree, &build, "bears2", 10),
        Some(says(Later(30), &["first", "second"]))
    );
    assert_eq!(
        card_of(&tree, &build, "bears2", 65),
        Some(says(Later(70), &["last"]))
    );
}

#[test]
fn a_passive_taken_neither_at_the_level_nor_after_it_says_nothing_nor_does_a_place_not_drawn() {
    let tree = druid_tree();
    let build = oracle_taking(&json!([
        {"id": "bears1", "level_interval": [1, 100]},
        {"id": "bears3", "level_interval": [10, 20], "additional_text": "given back"}
    ]));

    assert_eq!(card_of(&tree, &build, "bears3", 21), None);
    assert_eq!(card_of(&tree, &build, "bears2", 21), None);
    let places_drawn = tree.drawn_for(&build).passives.len();
    assert_eq!(
        tree.passive_on_its_card(&build, DrawnPlace(places_drawn), 21),
        None
    );
}

#[test]
fn a_passive_gone_from_one_weapon_set_to_the_other_is_taken_since_the_set_it_is_in_has_it() {
    let tree = druid_tree();
    let build = oracle_taking(&json!([
        {"id": "bears1", "level_interval": [10, 30], "weapon_set": 1},
        {"id": "bears1", "level_interval": [31, 100], "weapon_set": 2}
    ]));

    assert_eq!(
        [20, 50].map(|level| card_of(&tree, &build, "bears1", level)),
        [Some(says(Since(10), &[])), Some(says(Since(31), &[]))]
    );
}

#[test]
fn a_passive_of_the_ascendancy_is_taken_since_the_build_holds_it_in_a_set_or_another() {
    let tree = druid_tree();
    let goes_to_the_other_set = |id: &str, second_from: u32| {
        oracle_taking(&json!([
            {"id": id, "level_interval": [10, 20], "weapon_set": 1},
            {"id": id, "level_interval": [second_from, 100], "weapon_set": 2}
        ]))
    };
    let card_at_30 = |id: &str, second_from: u32| {
        card_of(&tree, &goes_to_the_other_set(id, second_from), id, 30)
    };

    // One thing whatever its sets, as its changes and its ring say: since 10, whether it goes
    // to set II at 21 or holds it from 15. Its nearest neighbour, a passive of every build
    // written alike, is taken since the set it is in at the level has it.
    assert_eq!(
        card_at_30("AscendancyDruid1Small1", 21),
        Some(says(Since(10), &[]))
    );
    assert_eq!(
        card_at_30("AscendancyDruid1Small1", 15),
        Some(says(Since(10), &[]))
    );
    assert_eq!(card_at_30("bears1", 21), Some(says(Since(21), &[])));
    assert_eq!(card_at_30("bears1", 15), Some(says(Since(15), &[])));
}
