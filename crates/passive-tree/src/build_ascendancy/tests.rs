use serde_json::{Value, json};

use crate::build_ascendancy::is_offered_to;
use crate::fixtures::witch_tree;
use crate::{PassiveTree, ReplaceableKind, ReplacementPassive};

/// The ids of the passives of [`witch_tree`] the game offers to a build of this ascendancy,
/// if it names one, sorted.
fn ids_offered_to(ascendancy_id: Option<&str>) -> Vec<String> {
    let tree = PassiveTree::read(&witch_tree().to_string()).unwrap();
    let ascendancy_of_build = ascendancy_id.map(|id| tree.build_ascendancy(id).unwrap());
    let passives = tree.passives().iter();
    passives
        .filter(|passive| is_offered_to(ascendancy_of_build, passive))
        .map(|passive| passive.id.clone())
        .collect()
}

#[test]
fn an_ascendancy_is_offered_its_own_passives_and_those_behind_it_alone() {
    assert_eq!(
        ids_offered_to(Some("Witch1")),
        ["AscendancyWitch1Start", "spells1", "spells2", "witch_start"]
    );
}

#[test]
fn an_ascendancy_without_a_passive_of_its_own_is_offered_those_of_the_ascendancy_it_names() {
    // `Witch1b` has the passives of `Witch1`, but not the passive of every class the game
    // offers to `Witch1` alone, `spells2`: the condition of a passive names one ascendancy.
    assert_eq!(
        ids_offered_to(Some("Witch1b")),
        ["AscendancyWitch1Start", "spells1", "witch_start"]
    );
}

#[test]
fn a_build_without_an_ascendancy_is_offered_the_passives_of_every_build() {
    assert_eq!(ids_offered_to(None), ["spells1", "witch_start"]);
}

#[test]
fn an_ascendancy_no_class_of_the_tree_has_is_not_found() {
    let tree = PassiveTree::read(&witch_tree().to_string()).unwrap();

    assert!(tree.build_ascendancy("Witch2").is_none());
    // Nor the name of a class, which a build file doesn't write.
    assert!(tree.build_ascendancy("Witch").is_none());
    assert!(tree.build_ascendancy("Witch1b").is_some());
}

/// The id of the passive a build of this ascendancy has in place of a passive, if any, in the
/// tree written as `tree_file`.
fn replacement_id(tree_file: &Value, ascendancy_id: &str, passive_id: &str) -> Option<String> {
    let tree = PassiveTree::read(&tree_file.to_string()).unwrap();
    let ascendancy_of_build = tree.build_ascendancy(ascendancy_id).unwrap();
    let replacement = ascendancy_of_build.replacement_of(passive_id);
    replacement.map(|replacement| replacement.id.clone())
}

#[test]
fn an_ascendancy_has_the_passives_its_class_and_itself_have_in_place_of_others() {
    let tree = PassiveTree::read(&witch_tree().to_string()).unwrap();
    let replacement_of = |ascendancy_id: &str, passive_id: &str| {
        let ascendancy_of_build = tree.build_ascendancy(ascendancy_id).unwrap();
        ascendancy_of_build.replacement_of(passive_id)
    };

    let of_the_witch = ReplacementPassive {
        id: "witch_spells1".to_owned(),
        kind: ReplaceableKind::Notable,
        icon_index: 10,
    };
    assert_eq!(replacement_of("Witch1", "spells1"), Some(&of_the_witch));
    assert_eq!(replacement_of("Witch1b", "spells1"), Some(&of_the_witch));
    // Its own, which the ascendancy whose passives it has doesn't have.
    assert_eq!(
        replacement_of("Witch1b", "AscendancyWitch1Start"),
        Some(&ReplacementPassive {
            id: "AscendancyAltWitch1Start".to_owned(),
            kind: ReplaceableKind::Small,
            icon_index: 9,
        })
    );
    assert_eq!(replacement_of("Witch1", "AscendancyWitch1Start"), None);
    assert_eq!(replacement_of("Witch1", "witch_start"), None);
}

#[test]
fn an_ascendancy_does_not_have_the_replacements_of_another_class() {
    let mut tree_file = witch_tree();
    // The Sorceress starts where the Witch does, with the same passives around.
    tree_file["classes"]["Sorceress"] =
        json!({"start": "witch_start", "ascendancies": {"Sorceress1": {}}});

    assert_eq!(replacement_id(&tree_file, "Sorceress1", "spells1"), None);
    assert_eq!(
        replacement_id(&tree_file, "Witch1", "spells1"),
        Some("witch_spells1".to_owned())
    );
}

#[test]
fn the_replacement_of_an_ascendancy_comes_before_that_of_its_class() {
    let mut tree_file = witch_tree();
    tree_file["classes"]["Witch"]["ascendancies"]["Witch1b"]["replacements"]["spells1"] =
        json!({"id": "abyssal_spells1", "kind": "small", "iconIndex": 11});

    assert_eq!(
        replacement_id(&tree_file, "Witch1b", "spells1"),
        Some("abyssal_spells1".to_owned())
    );
    assert_eq!(
        replacement_id(&tree_file, "Witch1", "spells1"),
        Some("witch_spells1".to_owned())
    );
}
