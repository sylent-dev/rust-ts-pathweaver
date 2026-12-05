use std::collections::BTreeSet;

use serde_json::json;

use crate::fixtures::{ids_reached_from, read_witch_tree_with, witch_tree};
use crate::{PassiveKind, PassiveTree, TreeError, TreePart};

/// The tree of [`witch_tree`], read.
fn read_witch_tree() -> PassiveTree {
    PassiveTree::read(&witch_tree().to_string()).unwrap()
}

/// The ids of the neighbours of the passive `id`, in the order the tree gives them.
fn neighbour_ids<'tree>(tree: &'tree PassiveTree, id: &str) -> Option<Vec<&'tree str>> {
    let neighbours = tree.neighbours(id)?;
    Some(neighbours.map(|passive| passive.id.as_str()).collect())
}

/// The error of a link from `from` to `to` whose passive `id` the tree doesn't have.
fn unknown_passive_of_link(id: &str, (from, to): (&str, &str)) -> TreeError {
    TreeError::UnknownPassive {
        id: id.to_owned(),
        named_by: TreePart::Link {
            from: from.to_owned(),
            to: to.to_owned(),
        },
    }
}

#[test]
fn a_passive_is_found_by_its_id_with_its_kind() {
    let tree = read_witch_tree();

    let kind_of = |id: &str| tree.passive(id).map(|passive| passive.kind);
    assert_eq!(kind_of("witch_start"), Some(PassiveKind::ClassStart));
    assert_eq!(kind_of("spells1"), Some(PassiveKind::Small));
    assert_eq!(kind_of("spells2"), Some(PassiveKind::Notable));
    assert_eq!(
        kind_of("AscendancyWitch1Start"),
        Some(PassiveKind::AscendancyStart)
    );
    assert_eq!(
        tree.passive("spells2").map(|passive| passive.id.as_str()),
        Some("spells2")
    );
}

#[test]
fn an_id_is_looked_up_exactly() {
    let tree = read_witch_tree();

    for id in ["spells9", "spells", "spells10", "Spells1", " spells1", ""] {
        assert_eq!(tree.passive(id), None, "{id:?}");
        assert_eq!(neighbour_ids(&tree, id), None, "{id:?}");
    }
    // The id of a replacement, the id of an ascendancy and the name of a class aren't those of
    // a passive of the tree.
    for id in ["witch_spells1", "Witch1", "Witch"] {
        assert_eq!(tree.passive(id), None, "{id:?}");
    }
}

#[test]
fn the_neighbours_of_a_passive_are_those_a_link_joins_it_to_in_either_direction() {
    let tree = read_witch_tree();

    // `witch_start` to `spells1`, then `spells2` to `spells1`: in the order of the links.
    assert_eq!(
        neighbour_ids(&tree, "spells1"),
        Some(vec!["witch_start", "spells2"])
    );
    assert_eq!(neighbour_ids(&tree, "witch_start"), Some(vec!["spells1"]));
    assert_eq!(neighbour_ids(&tree, "spells2"), Some(vec!["spells1"]));
}

#[test]
fn a_passive_without_a_link_has_no_neighbour() {
    let tree = read_witch_tree();

    assert_eq!(neighbour_ids(&tree, "AscendancyWitch1Start"), Some(vec![]));
}

#[test]
fn a_walk_stops_at_a_passive_it_may_not_go_through() {
    let tree = read_witch_tree();

    // `spells2` is behind `spells1`, which the walk may not go through.
    assert_eq!(
        ids_reached_from(&tree, "witch_start", |id| id == "spells2"),
        BTreeSet::from(["witch_start"])
    );
    assert_eq!(
        ids_reached_from(&tree, "witch_start", |_| true),
        BTreeSet::from(["spells1", "spells2", "witch_start"])
    );
}

#[test]
fn a_link_joins_two_passives_of_the_tree() {
    assert_eq!(
        read_witch_tree_with("/links/0/from", json!("spells9")),
        Err(unknown_passive_of_link("spells9", ("spells9", "spells1")))
    );
    assert_eq!(
        read_witch_tree_with("/links/1/to", json!("spells9")),
        Err(unknown_passive_of_link("spells9", ("spells2", "spells9")))
    );
    // The id of an ascendancy isn't that of a passive.
    assert_eq!(
        read_witch_tree_with("/links/0/to", json!("Witch1")),
        Err(unknown_passive_of_link("Witch1", ("witch_start", "Witch1")))
    );
}
