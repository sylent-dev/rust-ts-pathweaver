use crate::PassiveTree;
use crate::build_ascendancy::is_offered_to;
use crate::fixtures::witch_tree;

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
