use pathweaver_build_file::Build;
use serde_json::{Value, json};

use crate::fixtures::{assert_listed_when_not_drawn, witch_tree};
use crate::{NotDrawnReason, PassiveTree};

/// A build of this ascendancy, if any, that takes these passives.
fn build_taking(ascendancy: Option<&str>, passives: &Value) -> Build {
    let mut build = json!({"name": "A Witch", "passives": passives});
    if let Some(ascendancy) = ascendancy {
        build["ascendancy"] = json!(ascendancy);
    }
    Build::read(&build.to_string()).unwrap()
}

/// The passives the tree doesn't draw for a build: each by its id, the first and the last of its
/// levels, and why.
fn not_drawn_for<'build, 'tree>(
    tree: &'tree PassiveTree,
    build: &'build Build,
) -> Vec<(&'build str, (u32, u32), NotDrawnReason<'tree>)> {
    let not_drawn = tree.passives_not_drawn(build);
    not_drawn
        .iter()
        .map(|passive| {
            let levels = (passive.levels.first(), passive.levels.last());
            (passive.id, levels, passive.reason)
        })
        .collect()
}

#[test]
fn the_passives_the_tree_draws_for_the_build_are_not_listed() {
    let tree = PassiveTree::read(&witch_tree().to_string()).unwrap();
    // Of every build, of its ascendancy, and offered to it alone.
    let build = build_taking(
        Some("Witch1"),
        &json!(["witch_start", "spells1", "AscendancyWitch1Start", "spells2"]),
    );

    assert_eq!(not_drawn_for(&tree, &build), []);
}

#[test]
fn an_id_the_tree_doesnt_have_is_listed_with_the_levels_of_its_entry() {
    let tree = PassiveTree::read(&witch_tree().to_string()).unwrap();
    let build = build_taking(
        Some("Witch1"),
        &json!([
            "spells1",
            {"id": "not_a_real_passive_123", "level_interval": [41, 100]},
            {"id": "not_a_real_passive_123", "level_interval": [10, 20], "weapon_set": 1}
        ]),
    );

    assert_eq!(
        not_drawn_for(&tree, &build),
        [
            ("not_a_real_passive_123", (41, 100), NotDrawnReason::Unknown),
            ("not_a_real_passive_123", (10, 20), NotDrawnReason::Unknown),
        ]
    );
}

#[test]
fn a_passive_the_game_offers_to_another_ascendancy_is_listed_with_that_ascendancy() {
    let tree = PassiveTree::read(&witch_tree().to_string()).unwrap();
    let not_drawn = |ascendancy, passive| {
        let build = build_taking(ascendancy, &json!(["spells1", passive]));
        let not_drawn = tree.passives_not_drawn(&build);
        not_drawn
            .iter()
            .map(|passive| passive.reason)
            .collect::<Vec<_>>()
    };

    // `Witch1b` has the passives of `Witch1`, but the passive offered to `Witch1` alone isn't its.
    assert_eq!(not_drawn(Some("Witch1b"), "AscendancyWitch1Start"), []);
    assert_eq!(
        not_drawn(Some("Witch1b"), "spells2"),
        [NotDrawnReason::OfAnotherAscendancy("Witch1")]
    );
    // A build that names no ascendancy, or one the tree doesn't have, is offered none of them.
    for ascendancy in [None, Some("Witch9")] {
        assert_eq!(
            not_drawn(ascendancy, "AscendancyWitch1Start"),
            [NotDrawnReason::OfAnotherAscendancy("Witch1")],
            "{ascendancy:?}"
        );
    }
}

#[test]
fn an_entry_that_applies_at_no_level_is_not_listed() {
    let tree = PassiveTree::read(&witch_tree().to_string()).unwrap();
    let build = build_taking(
        Some("Witch1"),
        &json!(["spells1", {"id": "not_a_real_passive_123", "level_interval": [50, 10]}]),
    );

    assert_eq!(not_drawn_for(&tree, &build), []);
}

#[test]
fn every_passive_taken_is_drawn_or_listed_never_both_whatever_its_offer_and_the_ascendancy() {
    let tree = PassiveTree::read(&witch_tree().to_string()).unwrap();
    // Of every build, offered to one ascendancy alone, of an ascendancy, an id the tree doesn't
    // have, and an id too long, which the build ignores: under Ignored, never under Passives.
    let passives = json!([
        "witch_start",
        "spells1",
        "spells2",
        "AscendancyWitch1Start",
        "not_a_real_passive_123",
        "a".repeat(201)
    ]);

    for ascendancy in [Some("Witch1"), Some("Witch1b"), None, Some("Witch9")] {
        let build = build_taking(ascendancy, &passives);
        assert_listed_when_not_drawn(&tree, &build, &format!("{ascendancy:?}"));
        let not_drawn = tree.passives_not_drawn(&build);
        assert!(
            not_drawn.iter().all(|passive| passive.id.len() <= 200),
            "{ascendancy:?}"
        );
    }
}
