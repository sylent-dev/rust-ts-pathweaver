//! The tree of the version of the game the website shows, read from its file as it is
//! committed: the tests to read again, and to record again, when a new version of the game is
//! converted (the `update-game-data` skill). The numbers of the file itself are recorded by
//! `web/src/lib/game-data/passive-tree.version.spec.ts`; here, what the core makes of it.

use std::collections::BTreeSet;

use crate::{PassiveKind, PassiveTree, TreePassive, TreePosition};

/// The file of the version, `GAME_VERSION` of `web/src/lib/game-data/format.ts`.
const TREE_JSON: &str = include_str!("../../../web/src/lib/game-data/0.5.5/tree.json");

/// The tree of the version, read.
fn tree_of_the_version() -> PassiveTree {
    PassiveTree::read(TREE_JSON).unwrap()
}

/// The ids of the neighbours of the passive `id`, sorted.
fn sorted_neighbour_ids<'tree>(tree: &'tree PassiveTree, id: &str) -> Vec<&'tree str> {
    let neighbours = tree.neighbours(id).unwrap();
    let mut ids: Vec<&str> = neighbours.map(|passive| passive.id.as_str()).collect();
    ids.sort_unstable();
    ids
}

/// The ids of the passives a walk along the links reaches from the passive `start`, itself
/// among them.
fn ids_reached_from<'tree>(tree: &'tree PassiveTree, start: &'tree str) -> BTreeSet<&'tree str> {
    let mut reached = BTreeSet::from([start]);
    let mut ids_to_walk_from = vec![start];
    while let Some(id) = ids_to_walk_from.pop() {
        for neighbour in tree.neighbours(id).unwrap() {
            if reached.insert(&neighbour.id) {
                ids_to_walk_from.push(&neighbour.id);
            }
        }
    }
    reached
}

// Measured on 2026-12-05 at 0.5.5 (the tree export at `bd87e65`), as the tests below.
#[test]
fn the_tree_of_the_version_is_read_whole() {
    let tree = tree_of_the_version();

    assert_eq!(tree.passives().len(), 4_544);
    assert_eq!(tree.links().len(), 5_185);
    let class_names: Vec<&str> = tree.classes().keys().map(String::as_str).collect();
    assert_eq!(
        class_names,
        [
            "Druid",
            "Huntress",
            "Mercenary",
            "Monk",
            "Ranger",
            "Sorceress",
            "Warrior",
            "Witch"
        ]
    );
}

#[test]
fn each_passive_of_the_version_is_of_a_kind() {
    let tree = tree_of_the_version();

    let count_of = |kind: PassiveKind| {
        let passives = tree.passives().iter();
        passives.filter(|passive| passive.kind == kind).count()
    };
    assert_eq!(
        [
            PassiveKind::Small,
            PassiveKind::Attribute,
            PassiveKind::Notable,
            PassiveKind::Keystone,
            PassiveKind::JewelSocket,
            PassiveKind::ClassStart,
            PassiveKind::AscendancyStart,
        ]
        .map(count_of),
        [2_980, 293, 1_191, 33, 19, 6, 22]
    );
}

#[test]
fn a_passive_of_the_version_is_found_by_its_id_with_its_neighbours() {
    let tree = tree_of_the_version();

    // The first passive of the Ranger and of the Huntress, between their start and two others.
    assert_eq!(
        tree.passive("projectiles15"),
        Some(&TreePassive {
            id: "projectiles15".to_owned(),
            position: TreePosition {
                x: 1535.77,
                y: 727.99
            },
            kind: PassiveKind::Small,
            icon_index: Some(208),
            ascendancy: None,
            unlocked_by: None,
            hides_its_links: false,
        })
    );
    assert_eq!(
        sorted_neighbour_ids(&tree, "projectiles15"),
        ["dexterity17", "projectiles22", "ranger596"]
    );
    // The start of two classes: their two first passives, and the starts of their ascendancies.
    assert_eq!(
        tree.passive("ranger596").map(|passive| passive.kind),
        Some(PassiveKind::ClassStart)
    );
    assert_eq!(
        sorted_neighbour_ids(&tree, "ranger596"),
        [
            "AscendancyHuntress1Start",
            "AscendancyHuntress2Start",
            "AscendancyHuntress3Start",
            "AscendancyRanger1Start",
            "AscendancyRanger3Start",
            "evasion11",
            "projectiles15",
        ]
    );
}

#[test]
fn each_link_of_the_version_makes_its_two_passives_neighbours_once() {
    let tree = tree_of_the_version();

    for link in tree.links() {
        let times_neighbour_of = |id: &str, neighbour_id: &str| {
            let neighbours = tree.neighbours(id).unwrap();
            neighbours
                .filter(|passive| passive.id == neighbour_id)
                .count()
        };
        assert_eq!(times_neighbour_of(&link.from, &link.to), 1, "{link:?}");
        assert_eq!(times_neighbour_of(&link.to, &link.from), 1, "{link:?}");
    }
    // Two ends per link, and no neighbour without a link.
    let neighbour_counts = tree
        .passives()
        .iter()
        .map(|passive| tree.neighbours(&passive.id).unwrap().count());
    assert_eq!(neighbour_counts.sum::<usize>(), 2 * 5_185);
}

#[test]
fn the_links_of_the_version_join_every_passive_to_the_start_of_each_class_but_22() {
    let tree = tree_of_the_version();

    let passives_without_a_link: Vec<&TreePassive> = tree
        .passives()
        .iter()
        .filter(|passive| tree.neighbours(&passive.id).unwrap().count() == 0)
        .collect();
    // The `isBlighted` nodes of the tree export, which nothing links (`docs/game-data.md`).
    let count_without_a_link_of = |kind: PassiveKind| {
        let passives = passives_without_a_link.iter();
        passives.filter(|passive| passive.kind == kind).count()
    };
    assert_eq!(passives_without_a_link.len(), 22);
    assert_eq!(count_without_a_link_of(PassiveKind::Notable), 16);
    assert_eq!(count_without_a_link_of(PassiveKind::JewelSocket), 6);

    // Every other passive, those of the ascendancies with them: the tree export links the start
    // of a class to the start of each of its ascendancies.
    for class in tree.classes().values() {
        assert_eq!(
            ids_reached_from(&tree, &class.start).len(),
            4_544 - 22,
            "{}",
            class.start
        );
    }
}
