use serde_json::json;

use crate::fixtures::read_witch_tree_with;
use crate::{TreeError, TreePart};

/// The error of a passive `id` that `named_by` names and the tree doesn't have.
fn unknown_passive(id: &str, named_by: TreePart) -> TreeError {
    TreeError::UnknownPassive {
        id: id.to_owned(),
        named_by,
    }
}

/// The error of an ascendancy `id` that `named_by` names and no class of the tree has.
fn unknown_ascendancy(id: &str, named_by: TreePart) -> TreeError {
    TreeError::UnknownAscendancy {
        id: id.to_owned(),
        named_by,
    }
}

fn passive(id: &str) -> TreePart {
    TreePart::Passive { id: id.to_owned() }
}

fn class(name: &str) -> TreePart {
    TreePart::Class {
        name: name.to_owned(),
    }
}

fn ascendancy(id: &str) -> TreePart {
    TreePart::Ascendancy { id: id.to_owned() }
}

/// A passive a class or an ascendancy has in place of `replaced`, as the file writes them.
fn replacement_of(replaced: &str) -> serde_json::Value {
    json!({replaced: {"id": "another_passive", "kind": "small", "iconIndex": 1}})
}

#[test]
fn a_passive_names_an_ascendancy_of_a_class() {
    assert_eq!(
        read_witch_tree_with(
            "/passives/AscendancyWitch1Start/ascendancy",
            json!("Witch2")
        ),
        Err(unknown_ascendancy(
            "Witch2",
            passive("AscendancyWitch1Start")
        ))
    );
    // The name of a class and the id of a passive aren't those of an ascendancy.
    assert_eq!(
        read_witch_tree_with("/passives/AscendancyWitch1Start/ascendancy", json!("Witch")),
        Err(unknown_ascendancy(
            "Witch",
            passive("AscendancyWitch1Start")
        ))
    );
    assert_eq!(
        read_witch_tree_with(
            "/passives/AscendancyWitch1Start/ascendancy",
            json!("spells1")
        ),
        Err(unknown_ascendancy(
            "spells1",
            passive("AscendancyWitch1Start")
        ))
    );
}

#[test]
fn the_game_offers_a_passive_on_an_ascendancy_and_on_passives_of_the_tree() {
    assert_eq!(
        read_witch_tree_with("/passives/spells2/unlockedBy/ascendancy", json!("Witch2")),
        Err(unknown_ascendancy("Witch2", passive("spells2")))
    );
    assert_eq!(
        read_witch_tree_with(
            "/passives/spells2/unlockedBy/passives",
            json!(["spells1", "spells9"])
        ),
        Err(unknown_passive("spells9", passive("spells2")))
    );
}

#[test]
fn a_class_starts_from_a_passive_of_the_tree() {
    assert_eq!(
        read_witch_tree_with("/classes/Witch/start", json!("witch_end")),
        Err(unknown_passive("witch_end", class("Witch")))
    );
}

#[test]
fn a_class_and_an_ascendancy_replace_passives_of_the_tree() {
    assert_eq!(
        read_witch_tree_with("/classes/Witch/replacements", replacement_of("spells9")),
        Err(unknown_passive("spells9", class("Witch")))
    );
    assert_eq!(
        read_witch_tree_with(
            "/classes/Witch/ascendancies/Witch1b/replacements",
            replacement_of("spells9")
        ),
        Err(unknown_passive("spells9", ascendancy("Witch1b")))
    );
    // The id of a replacement is its own: the id of no passive of the tree.
    assert!(
        read_witch_tree_with("/classes/Witch/replacements/spells1/id", json!("spells9")).is_ok()
    );
}

#[test]
fn an_ascendancy_has_the_passives_of_an_ascendancy_of_a_class() {
    assert_eq!(
        read_witch_tree_with(
            "/classes/Witch/ascendancies/Witch1b/passivesOf",
            json!("Witch2")
        ),
        Err(unknown_ascendancy("Witch2", ascendancy("Witch1b")))
    );
}
