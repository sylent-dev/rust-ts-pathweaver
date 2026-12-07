//! The tree of the version of the game the website shows, read from its file as it is
//! committed: the tests to read again, and to record again, when a new version of the game is
//! converted (the `update-game-data` skill). The numbers of the file itself are recorded by
//! `web/src/lib/game-data/passive-tree.version.spec.ts`; here, what the core makes of it.

use std::collections::BTreeSet;

use crate::fixtures::{ids_reached_from, tree_of_the_version};
use crate::{
    DrawnPassive, DrawnPlace, PassiveKind, PassiveTree, TreePassive, TreePosition, TurnWay,
};

/// The ids of the neighbours of the passive `id`, sorted.
fn sorted_neighbour_ids<'tree>(tree: &'tree PassiveTree, id: &str) -> Vec<&'tree str> {
    let neighbours = tree.neighbours(id).unwrap();
    let mut ids: Vec<&str> = neighbours.map(|passive| passive.id.as_str()).collect();
    ids.sort_unstable();
    ids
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
            costs_no_point: false,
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
    assert_eq!(neighbour_counts.sum::<usize>(), 2 * tree.links().len());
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
            ids_reached_from(&tree, &class.start, |_| true).len(),
            tree.passives().len() - passives_without_a_link.len(),
            "{}",
            class.start
        );
    }
}

#[test]
fn the_tree_of_the_version_draws_the_passives_of_every_build_in_one_piece() {
    let tree = tree_of_the_version();

    let drawn = tree.drawn_without_a_build();
    // Of the 4,544 passives, neither the 429 of the ascendancies, nor the 176 the game offers
    // to the Oracle alone, nor the 22 without a link.
    assert_eq!(drawn.passives.len(), 3_917);
    assert_eq!(drawn.links.len(), 4_552);
    let ways: Vec<TurnWay> = drawn
        .links
        .iter()
        .filter_map(|link| link.arc)
        .map(|arc| arc.turn_way)
        .collect();
    let count_of = |way: TurnWay| ways.iter().filter(|&&turn_way| turn_way == way).count();
    // 1,504 of its links are curved, the three along half a circle among them.
    assert_eq!(
        [TurnWay::Clockwise, TurnWay::Anticlockwise].map(count_of),
        [735, 769]
    );

    // No passive drawn is cut from the others by the passives left out: a walk along the links
    // drawn, from the first passive, reaches every one.
    let mut reached = BTreeSet::from([DrawnPlace(0)]);
    let mut places_to_walk_from = vec![DrawnPlace(0)];
    while let Some(place) = places_to_walk_from.pop() {
        for link in &drawn.links {
            let neighbour = match (link.from == place, link.to == place) {
                (true, _) => link.to,
                (_, true) => link.from,
                _ => continue,
            };
            if reached.insert(neighbour) {
                places_to_walk_from.push(neighbour);
            }
        }
    }
    assert_eq!(reached.len(), drawn.passives.len());
}

#[test]
fn the_tree_of_the_version_draws_for_each_ascendancy_its_passives_and_their_links() {
    let tree = tree_of_the_version();

    let ascendancy_ids = tree
        .classes()
        .values()
        .flat_map(|class| class.ascendancies.keys());
    let mut drawn_counts: Vec<(&str, usize, usize)> = ascendancy_ids
        .map(|id| {
            let drawn = tree.drawn_for_a_build(Some(id), &BTreeSet::new());
            (id.as_str(), drawn.passives.len(), drawn.links.len())
        })
        .collect();
    drawn_counts.sort_unstable();
    // Beside the 3,917 passives and the 4,552 links of every build: the passives of the
    // ascendancy (429 for the 22 that have their own, those of the Lich for the Abyssal Lich,
    // `Witch3b`) and the links between them, but those the game hides around « Smith's
    // Masterwork » of the Smith of Kitava (`Warrior3`); for the Oracle (`Druid1`), the 176
    // passives the game offers to it alone too. No link from the start of a class to that of
    // an ascendancy, nor from the Pathfinder (`Ranger3`) to the passives of other classes.
    assert_eq!(
        drawn_counts,
        [
            ("Druid1", 4_110, 4_765),
            ("Druid2", 3_934, 4_568),
            ("Huntress1", 3_936, 4_570),
            ("Huntress2", 3_935, 4_569),
            ("Huntress3", 3_934, 4_570),
            ("Mercenary1", 3_938, 4_572),
            ("Mercenary2", 3_934, 4_568),
            ("Mercenary3", 3_937, 4_571),
            ("Monk1", 3_934, 4_568),
            ("Monk2", 3_937, 4_572),
            ("Monk3", 3_941, 4_575),
            ("Ranger1", 3_936, 4_570),
            ("Ranger3", 3_941, 4_575),
            ("Sorceress1", 3_938, 4_572),
            ("Sorceress2", 3_934, 4_568),
            ("Sorceress3", 3_940, 4_574),
            ("Warrior1", 3_934, 4_568),
            ("Warrior2", 3_934, 4_568),
            ("Warrior3", 3_941, 4_563),
            ("Witch1", 3_940, 4_574),
            ("Witch2", 3_935, 4_569),
            ("Witch3", 3_936, 4_570),
            ("Witch3b", 3_936, 4_570),
        ]
    );
}

#[test]
fn the_tree_of_the_version_draws_the_passives_of_three_classes_and_of_the_abyssal_lich_as_others() {
    let tree = tree_of_the_version();

    let mut replacement_counts = Vec::new();
    for (class_name, class) in tree.classes() {
        for ascendancy_id in class.ascendancies.keys() {
            let drawn = tree.drawn_for_a_build(Some(ascendancy_id), &BTreeSet::new());
            let passives = drawn.passives.iter();
            let replacement_count = passives
                .filter(|passive| passive.replacement.is_some())
                .count();
            if replacement_count > 0 {
                replacement_counts.push((
                    class_name.as_str(),
                    ascendancy_id.as_str(),
                    replacement_count,
                ));
            }
        }
    }
    // The 18 of the Druid, the 18 of the Huntress and the 23 of the Witch, for each of their
    // ascendancies, and thirteen more of the passives of the Lich for the Abyssal Lich
    // (`Witch3b`); none without a link, which the tree wouldn't draw.
    assert_eq!(
        replacement_counts,
        [
            ("Druid", "Druid1", 18),
            ("Druid", "Druid2", 18),
            ("Huntress", "Huntress1", 18),
            ("Huntress", "Huntress2", 18),
            ("Huntress", "Huntress3", 18),
            ("Witch", "Witch1", 23),
            ("Witch", "Witch2", 23),
            ("Witch", "Witch3", 23),
            ("Witch", "Witch3b", 36),
        ]
    );
    // Four of the thirteen of the Abyssal Lich are notables, « Rupture the Flesh » in place
    // of « Rupture the Soul » of the Lich among them (`docs/game-data.md`, The passive tree).
    let of_the_abyssal_lich = tree.drawn_for_a_build(Some("Witch3b"), &BTreeSet::new());
    let passives_of_the_lich_replaced = of_the_abyssal_lich
        .passives
        .iter()
        .filter(|passive| passive.tree_passive.ascendancy.is_some())
        .filter(|passive| passive.replacement.is_some());
    let kinds_of_its_own_replacements: Vec<PassiveKind> = passives_of_the_lich_replaced
        .map(DrawnPassive::kind)
        .collect();
    let count_of = |kind: PassiveKind| {
        let kinds = kinds_of_its_own_replacements.iter();
        kinds.filter(|&&its_kind| its_kind == kind).count()
    };
    assert_eq!(kinds_of_its_own_replacements.len(), 13);
    assert_eq!(
        [PassiveKind::Notable, PassiveKind::Small].map(count_of),
        [4, 9]
    );
}

#[test]
fn eighteen_passives_of_the_version_cost_no_point() {
    let tree = tree_of_the_version();

    let free = tree
        .passives()
        .iter()
        .filter(|passive| passive.costs_no_point);
    let mut kinds_of_the_free: Vec<(&str, PassiveKind)> = free
        .map(|passive| (passive.id.as_str(), passive.kind))
        .collect();
    kinds_of_the_free.sort_unstable_by_key(|(id, _)| *id);
    // The three notables `isFree` in the export, then the fifteen options of a choice of an
    // ascendancy, all of an ascendancy.
    let (notables, options): (Vec<_>, Vec<_>) = kinds_of_the_free
        .iter()
        .partition(|(_, kind)| *kind == PassiveKind::Notable);
    let notable_ids: Vec<&str> = notables.iter().map(|(id, _)| *id).collect();
    assert_eq!(
        notable_ids,
        [
            "AscendancyHuntress2Notable9",
            "AscendancyWarrior3Notable6_0",
            "AscendancyWitch2Notable3"
        ]
    );
    assert_eq!(options.len(), 15);
    assert!(
        options
            .iter()
            .all(|(id, kind)| *kind == PassiveKind::Small && id.starts_with("Ascendancy"))
    );
}
