//! The tree of the version of the game the website shows, read from its file as it is
//! committed: the tests to read again, and to record again, when a new version of the game is
//! converted (the `update-poe2-data` skill). The numbers of the file itself are recorded by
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

// Measured on 2026-12-24 at 1.0.1 (the tree export at `1a72b08`), as the tests below.
#[test]
fn the_tree_of_the_version_is_read_whole() {
    let tree = tree_of_the_version();

    assert_eq!(tree.passives().len(), 5_003);
    assert_eq!(tree.links().len(), 5_719);
    let class_names: Vec<&str> = tree.classes().keys().map(String::as_str).collect();
    assert_eq!(
        class_names,
        [
            "Druid",
            "Duelist",
            "Huntress",
            "Mercenary",
            "Monk",
            "Ranger",
            "Shadow",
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
        [3_234, 305, 1_327, 38, 67, 6, 26]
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
            icon_index: Some(216),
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
fn the_links_of_the_version_join_every_passive_to_the_start_of_each_class_but_23() {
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
    assert_eq!(passives_without_a_link.len(), 23);
    assert_eq!(count_without_a_link_of(PassiveKind::Notable), 17);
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
    // Of the 5,003 passives, neither the 507 of the ascendancies, nor the 176 the game offers
    // to the Oracle alone, nor the 23 without a link.
    assert_eq!(drawn.passives.len(), 4_297);
    assert_eq!(drawn.links.len(), 5_000);
    let ways: Vec<TurnWay> = drawn
        .links
        .iter()
        .filter_map(|link| link.arc)
        .map(|arc| arc.turn_way)
        .collect();
    let count_of = |way: TurnWay| ways.iter().filter(|&&turn_way| turn_way == way).count();
    // 1,704 of its links are curved, the three along half a circle among them.
    assert_eq!(
        [TurnWay::Clockwise, TurnWay::Anticlockwise].map(count_of),
        [835, 869]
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
    // Beside the 4,297 passives and the 5,000 links of every build: the passives of the
    // ascendancy (507 for the 26 that have their own, those of the Lich for the Abyssal Lich,
    // `Witch3b`) and the links between them, but those the game hides around « Smith's
    // Masterwork » of the Smith of Kitava (`Warrior3`) and to the notables of the Master at
    // Arms (`Duelist1`); for the Oracle (`Druid1`), the 176 passives the game offers to it
    // alone too. No link from the start of a class to that of an ascendancy, nor from the two
    // paths of the Pathfinder (`Ranger3`) to the passives of other classes.
    assert_eq!(
        drawn_counts,
        [
            ("Druid1", 4_490, 5_215),
            ("Druid2", 4_314, 5_016),
            ("Duelist1", 4_334, 5_029),
            ("Duelist2", 4_313, 5_016),
            ("Huntress1", 4_316, 5_018),
            ("Huntress2", 4_315, 5_017),
            ("Huntress3", 4_316, 5_020),
            ("Mercenary1", 4_318, 5_020),
            ("Mercenary2", 4_314, 5_016),
            ("Mercenary3", 4_314, 5_016),
            ("Monk1", 4_314, 5_016),
            ("Monk2", 4_317, 5_020),
            ("Monk3", 4_318, 5_021),
            ("Ranger1", 4_314, 5_016),
            ("Ranger3", 4_316, 5_018),
            ("Shadow1", 4_315, 5_018),
            ("Shadow2", 4_316, 5_020),
            ("Sorceress1", 4_317, 5_020),
            ("Sorceress2", 4_314, 5_016),
            ("Sorceress3", 4_320, 5_022),
            ("Warrior1", 4_314, 5_016),
            ("Warrior2", 4_314, 5_016),
            ("Warrior3", 4_321, 5_011),
            ("Witch1", 4_320, 5_022),
            ("Witch2", 4_315, 5_017),
            ("Witch3", 4_316, 5_018),
            ("Witch3b", 4_316, 5_018),
        ]
    );
}

#[test]
fn the_tree_of_the_version_draws_the_passives_of_eight_classes_and_of_the_abyssal_lich_as_others() {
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
    // The 18 of the Druid, the 30 of the Duelist, the 18 of the Huntress, the 30 of the
    // Mercenary, the 35 of the Monk, the 35 of the Shadow, the 32 of the Warrior and the 23 of
    // the Witch, for each of their ascendancies (two classes share each start: the Duelist and
    // the Mercenary, the Shadow and the Monk, new at 1.0), and thirteen more of the passives of
    // the Lich for the Abyssal Lich (`Witch3b`); none without a link, which the tree wouldn't
    // draw.
    assert_eq!(
        replacement_counts,
        [
            ("Druid", "Druid1", 18),
            ("Druid", "Druid2", 18),
            ("Duelist", "Duelist1", 30),
            ("Duelist", "Duelist2", 30),
            ("Huntress", "Huntress1", 18),
            ("Huntress", "Huntress2", 18),
            ("Huntress", "Huntress3", 18),
            ("Mercenary", "Mercenary1", 30),
            ("Mercenary", "Mercenary2", 30),
            ("Mercenary", "Mercenary3", 30),
            ("Monk", "Monk1", 35),
            ("Monk", "Monk2", 35),
            ("Monk", "Monk3", 35),
            ("Shadow", "Shadow1", 35),
            ("Shadow", "Shadow2", 35),
            ("Warrior", "Warrior1", 32),
            ("Warrior", "Warrior2", 32),
            ("Warrior", "Warrior3", 32),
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
fn fifteen_passives_of_the_version_cost_no_point() {
    let tree = tree_of_the_version();

    let free = tree
        .passives()
        .iter()
        .filter(|passive| passive.costs_no_point);
    let mut kinds_of_the_free: Vec<(&str, PassiveKind)> = free
        .map(|passive| (passive.id.as_str(), passive.kind))
        .collect();
    kinds_of_the_free.sort_unstable_by_key(|(id, _)| *id);
    // The ten notables `isFree` in the export, seven of them of the Master at Arms, then the
    // five options of a choice of an ascendancy: three of the Master at Arms and, since 1.0.1,
    // the two paths of the Pathfinder; fifteen at 0.5.5, most of them a passive of variants
    // since 1.0, which costs a point.
    let (notables, options): (Vec<_>, Vec<_>) = kinds_of_the_free
        .iter()
        .partition(|(_, kind)| *kind == PassiveKind::Notable);
    let notable_ids: Vec<&str> = notables.iter().map(|(id, _)| *id).collect();
    assert_eq!(
        notable_ids,
        [
            "AscendancyDuelist1Style1Choice1Notable2",
            "AscendancyDuelist1Style1Choice1Notable3",
            "AscendancyDuelist1Style1Choice2Notable2",
            "AscendancyDuelist1Style1Choice2Notable3",
            "AscendancyDuelist1Style3Choice1Notable2_",
            "AscendancyDuelist1Style3Choice2Notable2",
            "AscendancyDuelist1Style3Choice3Notable3",
            "AscendancyHuntress2Notable9",
            "AscendancyWarrior3Notable6_0",
            "AscendancyWitch2Notable3"
        ]
    );
    assert_eq!(options.len(), 5);
    assert!(
        options
            .iter()
            .all(|(id, kind)| *kind == PassiveKind::Small && id.starts_with("Ascendancy"))
    );
}
