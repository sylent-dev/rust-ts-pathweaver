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

fn link(from: &str, to: &str) -> TreePart {
    TreePart::Link {
        from: from.to_owned(),
        to: to.to_owned(),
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
fn a_link_joins_two_passives_of_the_tree() {
    assert_eq!(
        read_witch_tree_with("/links/0/from", json!("spells9")),
        Err(unknown_passive("spells9", link("spells9", "spells1")))
    );
    assert_eq!(
        read_witch_tree_with("/links/1/to", json!("spells9")),
        Err(unknown_passive("spells9", link("spells2", "spells9")))
    );
    // The id of an ascendancy and the name of a class aren't those of a passive.
    assert_eq!(
        read_witch_tree_with("/links/0/to", json!("Witch1")),
        Err(unknown_passive("Witch1", link("witch_start", "Witch1")))
    );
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

#[test]
fn the_first_unknown_id_is_that_of_the_links_then_of_the_passives_then_of_the_classes() {
    let mut tree = crate::fixtures::witch_tree();
    *tree.pointer_mut("/classes/Witch/start").unwrap() = json!("witch_end");
    *tree
        .pointer_mut("/passives/AscendancyWitch1Start/ascendancy")
        .unwrap() = json!("Witch2");
    let read = |tree: &serde_json::Value| crate::PassiveTree::read(&tree.to_string());
    assert_eq!(
        read(&tree),
        Err(unknown_ascendancy(
            "Witch2",
            passive("AscendancyWitch1Start")
        ))
    );

    *tree.pointer_mut("/links/1/from").unwrap() = json!("spells9");
    assert_eq!(
        read(&tree),
        Err(unknown_passive("spells9", link("spells9", "spells1")))
    );
}
