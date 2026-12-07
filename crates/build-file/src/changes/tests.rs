use serde_json::{Map, Value, json};

use super::*;
use crate::Build;
use crate::changes::fixtures::{changes_of_each_level_alone, changes_of_the_whole_build};
use crate::fixtures::{
    AscendancyIds, build, held, hint, noted, passive_of_set, passive_of_the_ascendancy, support,
};

#[test]
fn a_skill_that_comes_brings_its_supports_and_they_dont_count_apart() {
    let build = build(json!({
        "skills": [
            { "id": "Spark" },
            { "id": "Comet", "level_interval": [59, 100], "additional_text": "The main skill", "support_skills": [
                { "id": "FromTheStart", "level_interval": [1, 100], "additional_text": "Always" },
                "Pierce",
                { "id": "Late", "level_interval": [70, 100] }
            ] }
        ]
    }));

    assert_eq!(
        build.changes_at(59, &WithoutTheTree),
        [Change::SkillAdded {
            skill: noted("Comet", &["The main skill"]),
            supports: vec![noted("FromTheStart", &["Always"]), held("Pierce")],
        }]
    );
}

#[test]
fn a_skill_that_goes_takes_its_supports_and_they_dont_count_apart() {
    let build = build(json!({
        "skills": [
            { "id": "Spark", "level_interval": [1, 58], "additional_text": "Until Comet", "support_skills": ["Pierce", "Fork"] },
            { "id": "Comet" }
        ]
    }));

    assert_eq!(
        build.changes_at(59, &WithoutTheTree),
        [Change::SkillRemoved { id: "Spark" }]
    );
}

#[test]
fn a_support_comes_onto_a_skill_already_there_and_leaves_one_that_stays() {
    let build = build(json!({
        "skills": [
            { "id": "Spark", "support_skills": [
                { "id": "Pierce", "level_interval": [1, 22] },
                { "id": "Fork", "level_interval": [23, 100], "additional_text": "Once it is found" }
            ] },
            { "id": "Comet", "support_skills": ["Pierce"] }
        ]
    }));

    assert_eq!(
        build.changes_at(23, &WithoutTheTree),
        [
            Change::SupportAdded(noted(support("Fork", "Spark"), &["Once it is found"])),
            Change::SupportRemoved(support("Pierce", "Spark")),
        ]
    );
}

#[test]
fn a_support_already_on_a_skill_comes_onto_another_one() {
    let build = build(json!({
        "skills": [
            { "id": "Spark", "support_skills": ["Pierce"] },
            { "id": "Comet", "support_skills": [{ "id": "Pierce", "level_interval": [30, 100] }] }
        ]
    }));

    assert_eq!(
        build.changes_at(30, &WithoutTheTree),
        [Change::SupportAdded(held(support("Pierce", "Comet")))]
    );
}

#[test]
fn an_entry_that_stops_and_starts_again_the_same_at_the_next_level_changes_nothing() {
    let build = build(json!({
        "passives": [
            { "id": "melee17", "level_interval": [1, 70], "weapon_set": 1 },
            { "id": "melee17", "level_interval": [71, 100], "weapon_set": 1 }
        ],
        "skills": [
            { "id": "Spark", "level_interval": [1, 70], "additional_text": "Main", "support_skills": [
                { "id": "Pierce", "additional_text": "Early" }
            ] },
            { "id": "Spark", "level_interval": [71, 100], "additional_text": " Main ", "support_skills": [
                { "id": "Pierce", "additional_text": "Early" }, "Fork"
            ] }
        ],
        "inventory_slots": [
            { "inventory_id": "Weapon1", "slot_x": 0, "level_interval": [1, 70], "additional_text": "Any wand" },
            { "inventory_id": "Weapon1", "slot_x": 1, "level_interval": [71, 100], "additional_text": "Any wand" }
        ]
    }));

    assert_eq!(
        build.changes_at(71, &WithoutTheTree),
        [Change::SupportAdded(held(support("Fork", "Spark")))]
    );
}

#[test]
fn an_entry_that_comes_back_with_another_note_is_a_change_of_its_note() {
    let build = build(json!({
        "skills": [
            { "id": "Spark", "level_interval": [1, 70], "additional_text": "For the campaign", "support_skills": [
                { "id": "Pierce", "additional_text": "Early" }, { "id": "Fork", "additional_text": "Kept" }
            ] },
            { "id": "Spark", "level_interval": [71, 100], "additional_text": "For the maps", "support_skills": [
                { "id": "Pierce" }, { "id": "Fork", "additional_text": "Kept" }
            ] },
            { "id": "Comet", "additional_text": "Unchanged" }
        ],
        "inventory_slots": [
            { "inventory_id": "Belt1", "level_interval": [1, 70], "additional_text": "Any belt\nLife" },
            { "inventory_id": "Belt1", "level_interval": [71, 100], "additional_text": "Any belt\nLife and resistances" },
            { "inventory_id": "Ring1", "unique_name": "Dream Fragments", "level_interval": [1, 70] },
            { "inventory_id": "Ring1", "unique_name": "Dream Fragments", "level_interval": [71, 100], "additional_text": "Keep it" }
        ]
    }));

    assert_eq!(
        build.changes_at(71, &WithoutTheTree),
        [
            Change::SkillNoteChanged(noted("Spark", &["For the maps"])),
            Change::SupportNoteChanged(held(support("Pierce", "Spark"))),
            Change::HintTextChanged(noted(
                hint("Belt1", HintItem::Named("Any belt")),
                &["Any belt\nLife and resistances"]
            )),
            Change::HintTextChanged(noted(
                hint("Ring1", HintItem::Unique("Dream Fragments")),
                &["Keep it"]
            )),
        ]
    );
}

#[test]
fn the_passives_taken_are_one_change_for_each_weapon_set_with_the_notes_of_each() {
    let build = build(json!({
        "passives": [
            "strength89",
            { "id": "second1", "level_interval": [10, 100], "weapon_set": 2 },
            { "id": "shared1", "level_interval": [10, 100], "additional_text": "First" },
            { "id": "first1", "level_interval": [10, 100], "weapon_set": 1 },
            { "id": "shared2", "level_interval": [10, 100], "weapon_set": 0 },
            { "id": "second2", "level_interval": [10, 100], "weapon_set": 2, "additional_text": "Swap" },
            { "id": "later", "level_interval": [11, 100] }
        ]
    }));

    assert_eq!(
        build.changes_at(10, &WithoutTheTree),
        [
            Change::PassivesTaken {
                group: PassiveGroup::WeaponSet(WeaponSet::Shared),
                passives: vec![noted("shared1", &["First"]), held("shared2")],
            },
            Change::PassivesTaken {
                group: PassiveGroup::WeaponSet(WeaponSet::First),
                passives: vec![held("first1")],
            },
            Change::PassivesTaken {
                group: PassiveGroup::WeaponSet(WeaponSet::Second),
                passives: vec![held("second1"), noted("second2", &["Swap"])],
            },
        ]
    );
    assert_eq!(
        build.changes_at(11, &WithoutTheTree),
        [Change::PassivesTaken {
            group: PassiveGroup::WeaponSet(WeaponSet::Shared),
            passives: vec![held("later")],
        }]
    );
}

#[test]
fn the_passives_of_an_ascendancy_taken_are_a_group_of_their_own_after_the_weapon_sets() {
    let build = build(json!({
        "passives": [
            "strength89",
            { "id": "Deadeye1", "level_interval": [10, 100], "additional_text": "First point" },
            { "id": "shared1", "level_interval": [10, 100] },
            { "id": "Deadeye2", "level_interval": [10, 100], "weapon_set": 1 },
            { "id": "first1", "level_interval": [10, 100], "weapon_set": 1 },
            { "id": "second1", "level_interval": [10, 100], "weapon_set": 2 }
        ]
    }));

    assert_eq!(
        build.changes_at(10, &AscendancyIds(&["Deadeye1", "Deadeye2"])),
        [
            Change::PassivesTaken {
                group: PassiveGroup::WeaponSet(WeaponSet::Shared),
                passives: vec![held("shared1")],
            },
            Change::PassivesTaken {
                group: PassiveGroup::WeaponSet(WeaponSet::First),
                passives: vec![held("first1")],
            },
            Change::PassivesTaken {
                group: PassiveGroup::WeaponSet(WeaponSet::Second),
                passives: vec![held("second1")],
            },
            Change::PassivesTaken {
                group: PassiveGroup::Ascendancy,
                passives: vec![noted("Deadeye1", &["First point"]), held("Deadeye2")],
            },
        ]
    );
}

#[test]
fn without_the_tree_the_passives_of_an_ascendancy_count_with_their_weapon_set() {
    let build = build(json!({
        "passives": [
            "strength89",
            { "id": "shared1", "level_interval": [10, 100] },
            { "id": "Deadeye1", "level_interval": [10, 100] },
            { "id": "Deadeye2", "level_interval": [10, 100], "weapon_set": 1 }
        ]
    }));

    assert_eq!(
        build.changes_at(10, &WithoutTheTree),
        [
            Change::PassivesTaken {
                group: PassiveGroup::WeaponSet(WeaponSet::Shared),
                passives: vec![held("shared1"), held("Deadeye1")],
            },
            Change::PassivesTaken {
                group: PassiveGroup::WeaponSet(WeaponSet::First),
                passives: vec![held("Deadeye2")],
            },
        ]
    );
}

#[test]
fn a_passive_of_an_ascendancy_taken_in_both_weapon_sets_is_one_passive_of_its_group_with_both_notes()
 {
    let build = build(json!({
        "passives": [
            "strength89",
            { "id": "Deadeye1", "level_interval": [10, 100], "weapon_set": 1, "additional_text": "Set I" },
            { "id": "Deadeye1", "level_interval": [10, 100], "weapon_set": 2, "additional_text": "Set II" }
        ]
    }));

    assert_eq!(
        build.changes_at(10, &AscendancyIds(&["Deadeye1"])),
        [Change::PassivesTaken {
            group: PassiveGroup::Ascendancy,
            passives: vec![noted("Deadeye1", &["Set I", "Set II"])],
        }]
    );
}

#[test]
fn the_passives_of_an_ascendancy_taken_and_their_notes_come_in_the_order_of_the_file() {
    let build = build(json!({
        "passives": [
            "strength89",
            { "id": "Deadeye2", "level_interval": [10, 100], "weapon_set": 2, "additional_text": "Set II" },
            { "id": "Deadeye1", "level_interval": [10, 100] },
            { "id": "Deadeye2", "level_interval": [10, 100], "weapon_set": 1, "additional_text": "Set I" }
        ]
    }));
    let expected = [Change::PassivesTaken {
        group: PassiveGroup::Ascendancy,
        passives: vec![noted("Deadeye2", &["Set II", "Set I"]), held("Deadeye1")],
    }];

    let changes = build.changes_at(10, &AscendancyIds(&["Deadeye1", "Deadeye2"]));
    assert_eq!(changes, expected);
    // As they are written, the notes come in the order of the file, which `==` doesn't compare.
    assert_eq!(format!("{changes:?}"), format!("{expected:?}"));
}

#[test]
fn a_passive_of_an_ascendancy_held_in_one_set_and_taken_in_the_other_later_changes_nothing() {
    let build = build(json!({
        "passives": [
            "strength89",
            { "id": "Deadeye1", "level_interval": [10, 100], "weapon_set": 1 },
            { "id": "Deadeye1", "level_interval": [20, 100], "weapon_set": 2 },
            { "id": "Deadeye2", "level_interval": [10, 100] },
            { "id": "Deadeye2", "level_interval": [30, 100], "weapon_set": 1 }
        ]
    }));
    let ascendancy = AscendancyIds(&["Deadeye1", "Deadeye2"]);

    assert_eq!(
        [
            build.changes_at(20, &ascendancy),
            build.changes_at(30, &ascendancy)
        ],
        [[], []]
    );
}

#[test]
fn a_passive_of_an_ascendancy_left_in_one_set_while_held_in_the_other_is_not_given_back() {
    let build = build(json!({
        "passives": [
            "strength89",
            { "id": "Deadeye3", "level_interval": [10, 49], "weapon_set": 1 },
            { "id": "Deadeye3", "level_interval": [10, 100], "weapon_set": 2 },
            { "id": "Deadeye4", "level_interval": [10, 59], "weapon_set": 1 },
            { "id": "Deadeye4", "level_interval": [10, 59], "weapon_set": 2 }
        ]
    }));
    let ascendancy = AscendancyIds(&["Deadeye3", "Deadeye4"]);

    assert_eq!(
        [
            build.changes_at(50, &ascendancy),
            build.changes_at(60, &ascendancy)
        ],
        [
            vec![],
            // Left in both sets at once: one passive given back, as it was one passive taken.
            vec![Change::PassivesGivenBack(vec![passive_of_the_ascendancy(
                "Deadeye4"
            )])]
        ]
    );
    // A marker where the passive goes from both sets, none where it stays in one.
    assert_eq!(build.changing_levels(&ascendancy).markers, [60]);
}

#[test]
fn the_passives_of_an_ascendancy_given_back_are_in_the_one_change_of_the_others() {
    let build = build(json!({
        "passives": [
            "strength89",
            { "id": "shared1", "level_interval": [1, 64] },
            { "id": "Deadeye1", "level_interval": [1, 64] }
        ]
    }));

    assert_eq!(
        build.changes_at(65, &AscendancyIds(&["Deadeye1"])),
        [Change::PassivesGivenBack(vec![
            passive_of_set("shared1", WeaponSet::Shared),
            passive_of_the_ascendancy("Deadeye1"),
        ])]
    );
}

#[test]
fn the_passives_given_back_are_one_change_whatever_their_weapon_set() {
    let build = build(json!({
        "passives": [
            { "id": "shared1", "level_interval": [1, 64], "additional_text": "Until the respec" },
            { "id": "kept", "level_interval": [1, 100] },
            { "id": "first1", "level_interval": [1, 64], "weapon_set": 1 },
            { "id": "second1", "level_interval": [1, 64], "weapon_set": 2 }
        ]
    }));

    assert_eq!(
        build.changes_at(65, &WithoutTheTree),
        [Change::PassivesGivenBack(vec![
            passive_of_set("shared1", WeaponSet::Shared),
            passive_of_set("first1", WeaponSet::First),
            passive_of_set("second1", WeaponSet::Second),
        ])]
    );
}

#[test]
fn a_passive_listed_again_while_it_is_held_changes_nothing_even_with_another_note() {
    let build = build(json!({
        "passives": [
            { "id": "intelligence59", "level_interval": [36, 100], "additional_text": "Point #47" },
            { "id": "intelligence59", "level_interval": [83, 100], "additional_text": "Point #106" }
        ]
    }));

    assert_eq!(build.changes_at(83, &WithoutTheTree), []);
}

#[test]
fn a_passive_that_moves_to_a_weapon_set_is_taken_there_and_given_back() {
    let build = build(json!({
        "passives": [
            { "id": "melee17", "level_interval": [1, 49] },
            { "id": "melee17", "level_interval": [50, 100], "weapon_set": 1 }
        ]
    }));

    assert_eq!(
        build.changes_at(50, &WithoutTheTree),
        [
            Change::PassivesTaken {
                group: PassiveGroup::WeaponSet(WeaponSet::First),
                passives: vec![held("melee17")],
            },
            Change::PassivesGivenBack(vec![passive_of_set("melee17", WeaponSet::Shared)]),
        ]
    );
}

#[test]
fn a_hint_comes_on_a_slot_and_goes() {
    let build = build(json!({
        "inventory_slots": [
            { "inventory_id": "Helm1", "level_interval": [1, 19], "additional_text": "Any helmet" },
            { "inventory_id": "Ring1", "level_interval": [20, 100], "unique_name": "Dream Fragments", "additional_text": "From the first boss" }
        ]
    }));

    assert_eq!(
        build.changes_at(20, &WithoutTheTree),
        [
            Change::HintAdded(noted(
                hint("Ring1", HintItem::Unique("Dream Fragments")),
                &["From the first boss"]
            )),
            Change::HintRemoved(hint("Helm1", HintItem::Named("Any helmet"))),
        ]
    );
}

#[test]
fn a_hint_replaces_another_when_one_comes_and_one_goes_on_its_slot() {
    let build = build(json!({
        "inventory_slots": [
            { "inventory_id": "BodyArmour1", "level_interval": [1, 64], "additional_text": "Wyrmscale Coat" },
            { "inventory_id": "BodyArmour1", "level_interval": [65, 100], "additional_text": "Sacramental Robe (Int Base)\nLife" },
            { "inventory_id": "Helm1", "level_interval": [1, 64], "additional_text": "Any helmet" },
            { "inventory_id": "Helm1", "level_interval": [65, 100], "unique_name": "The Black Crest" },
            { "inventory_id": "Belt1", "additional_text": "Any belt" }
        ]
    }));

    assert_eq!(
        build.changes_at(65, &WithoutTheTree),
        [
            Change::HintReplaced {
                hint: noted(
                    hint(
                        "BodyArmour1",
                        HintItem::Named("Sacramental Robe (Int Base)")
                    ),
                    &["Sacramental Robe (Int Base)\nLife"]
                ),
                before: HintItem::Named("Wyrmscale Coat"),
            },
            Change::HintReplaced {
                hint: held(hint("Helm1", HintItem::Unique("The Black Crest"))),
                before: HintItem::Named("Any helmet"),
            },
        ]
    );
}

#[test]
fn a_hint_replaces_another_beside_one_that_stays_on_their_slot() {
    let build = build(json!({
        "inventory_slots": [
            { "inventory_id": "Charm1", "additional_text": "Stone Charm" },
            { "inventory_id": "Charm1", "level_interval": [1, 9], "additional_text": "Thawing Charm" },
            { "inventory_id": "Charm1", "level_interval": [10, 100], "additional_text": "Golden Charm" }
        ]
    }));

    assert_eq!(
        build.changes_at(10, &WithoutTheTree),
        [Change::HintReplaced {
            hint: noted(
                hint("Charm1", HintItem::Named("Golden Charm")),
                &["Golden Charm"]
            ),
            before: HintItem::Named("Thawing Charm"),
        }]
    );
}

#[test]
fn where_several_hints_come_or_go_on_a_slot_none_replaces_another() {
    let build = build(json!({
        "inventory_slots": [
            { "inventory_id": "Charm1", "level_interval": [1, 64], "additional_text": "Thawing Charm" },
            { "inventory_id": "Charm1", "additional_text": "Stone Charm" },
            { "inventory_id": "Charm1", "level_interval": [65, 100], "additional_text": "Golden Charm" },
            { "inventory_id": "Charm1", "level_interval": [65, 100], "additional_text": "Silver Charm" },
            { "inventory_id": "Flask1", "level_interval": [1, 64], "additional_text": "Life Flask" },
            { "inventory_id": "Flask1", "level_interval": [1, 64], "additional_text": "Mana Flask" },
            { "inventory_id": "Flask1", "level_interval": [65, 100], "additional_text": "Ultimate Life Flask" },
            { "inventory_id": "Ring1", "level_interval": [1, 64], "additional_text": "Any ring" },
            { "inventory_id": "Ring2", "level_interval": [65, 100], "additional_text": "A better ring" }
        ]
    }));

    let charm = |name| hint("Charm1", HintItem::Named(name));
    let flask = |name| hint("Flask1", HintItem::Named(name));
    assert_eq!(
        build.changes_at(65, &WithoutTheTree),
        [
            Change::HintAdded(noted(charm("Golden Charm"), &["Golden Charm"])),
            Change::HintAdded(noted(charm("Silver Charm"), &["Silver Charm"])),
            Change::HintAdded(noted(
                flask("Ultimate Life Flask"),
                &["Ultimate Life Flask"]
            )),
            Change::HintAdded(noted(
                hint("Ring2", HintItem::Named("A better ring")),
                &["A better ring"]
            )),
            Change::HintRemoved(charm("Thawing Charm")),
            Change::HintRemoved(flask("Life Flask")),
            Change::HintRemoved(flask("Mana Flask")),
            Change::HintRemoved(hint("Ring1", HintItem::Named("Any ring"))),
        ]
    );
}

#[test]
fn the_changes_of_a_level_come_in_the_order_of_the_categories() {
    let build = build(json!({
        "passives": [
            { "id": "given_back", "level_interval": [1, 64] },
            { "id": "taken", "level_interval": [65, 100] }
        ],
        "skills": [
            { "id": "Retold", "level_interval": [1, 64], "additional_text": "Before", "support_skills": [
                { "id": "Leaves", "level_interval": [1, 64] },
                { "id": "Comes", "level_interval": [65, 100] }
            ] },
            { "id": "Goes", "level_interval": [1, 64] },
            { "id": "Retold", "level_interval": [65, 100], "additional_text": "After", "support_skills": [
                { "id": "Comes", "level_interval": [65, 100] }
            ] },
            { "id": "Comes", "level_interval": [65, 100] }
        ],
        "inventory_slots": [
            { "inventory_id": "Weapon1", "level_interval": [1, 64], "additional_text": "Any wand" },
            { "inventory_id": "Weapon1", "level_interval": [65, 100], "additional_text": "A better wand" },
            { "inventory_id": "Ring1", "level_interval": [1, 64], "additional_text": "Any ring" },
            { "inventory_id": "Ring2", "level_interval": [65, 100], "additional_text": "Another ring" }
        ]
    }));

    let changes = build.changes_at(65, &WithoutTheTree);

    assert_eq!(
        changes,
        [
            Change::SkillAdded {
                skill: held("Comes"),
                supports: vec![],
            },
            Change::SkillRemoved { id: "Goes" },
            Change::SupportAdded(held(support("Comes", "Retold"))),
            Change::SupportRemoved(support("Leaves", "Retold")),
            Change::PassivesTaken {
                group: PassiveGroup::WeaponSet(WeaponSet::Shared),
                passives: vec![held("taken")],
            },
            Change::PassivesGivenBack(vec![passive_of_set("given_back", WeaponSet::Shared)]),
            Change::HintAdded(noted(
                hint("Ring2", HintItem::Named("Another ring")),
                &["Another ring"]
            )),
            Change::HintReplaced {
                hint: noted(
                    hint("Weapon1", HintItem::Named("A better wand")),
                    &["A better wand"]
                ),
                before: HintItem::Named("Any wand"),
            },
            Change::HintRemoved(hint("Ring1", HintItem::Named("Any ring"))),
            Change::SkillNoteChanged(noted("Retold", &["After"])),
        ]
    );
    let without_marker: Vec<&Change> = changes
        .iter()
        .filter(|change| !change.makes_marker())
        .collect();
    assert_eq!(
        without_marker,
        [&Change::PassivesTaken {
            group: PassiveGroup::WeaponSet(WeaponSet::Shared),
            passives: vec![held("taken")],
        }]
    );
}

#[test]
fn a_change_of_note_or_of_text_makes_a_marker() {
    let changes = [
        Change::SkillNoteChanged(held("Spark")),
        Change::SupportNoteChanged(held(support("Pierce", "Spark"))),
        Change::HintTextChanged(held(hint("Belt1", HintItem::Named("Any belt")))),
    ];

    assert!(changes.iter().all(Change::makes_marker));
}

#[test]
fn nothing_changes_between_two_levels_that_hold_the_same() {
    let every_field = Build::read(include_str!("../../tests/builds/every-field.build")).unwrap();

    assert_eq!(every_field.changes_at(20, &WithoutTheTree), []);
    assert_ne!(every_field.changes_at(30, &WithoutTheTree), []);
}

#[test]
fn the_changes_of_a_build_are_those_of_each_level_where_something_changes() {
    let build = build(json!({
        "passives": [
            { "id": "melee17", "level_interval": [10, 100] },
            { "id": "melee18", "level_interval": [23, 100] }
        ],
        "skills": [
            { "id": "Spark", "level_interval": [1, 22] },
            { "id": "Comet", "level_interval": [23, 100] }
        ]
    }));

    assert_eq!(
        build.changes_by_level(&WithoutTheTree),
        [
            LevelChanges {
                level: 10,
                changes: vec![Change::PassivesTaken {
                    group: PassiveGroup::WeaponSet(WeaponSet::Shared),
                    passives: vec![held("melee17")],
                }],
            },
            LevelChanges {
                level: 23,
                changes: vec![
                    Change::SkillAdded {
                        skill: held("Comet"),
                        supports: vec![],
                    },
                    Change::SkillRemoved { id: "Spark" },
                    Change::PassivesTaken {
                        group: PassiveGroup::WeaponSet(WeaponSet::Shared),
                        passives: vec![held("melee18")],
                    },
                ],
            },
        ]
    );
}

#[test]
fn a_level_where_the_build_only_takes_passives_is_no_marker() {
    let build = build(json!({
        "passives": [
            { "id": "melee17", "level_interval": [10, 64] },
            { "id": "melee18", "level_interval": [11, 100], "weapon_set": 1 },
            { "id": "melee19", "level_interval": [65, 100] }
        ],
        "skills": [
            { "id": "Spark", "level_interval": [1, 22], "additional_text": "Early" },
            { "id": "Spark", "level_interval": [23, 100], "additional_text": "Late" },
            { "id": "Comet", "level_interval": [90, 100] }
        ],
        "inventory_slots": [{ "inventory_id": "Weapon1", "level_interval": [40, 100] }]
    }));

    let with_a_change: Vec<u32> = build
        .changes_by_level(&WithoutTheTree)
        .iter()
        .map(|level| level.level)
        .collect();
    assert_eq!(with_a_change, [10, 11, 23, 40, 65, 90]);
    assert_eq!(
        build.changing_levels(&WithoutTheTree).markers,
        [23, 40, 65, 90]
    );
}

#[test]
fn each_level_with_a_change_counts_its_changes_the_passives_taken_included() {
    let build = build(json!({
        "passives": [
            { "id": "melee17", "level_interval": [10, 100] },
            { "id": "melee18", "level_interval": [10, 100], "weapon_set": 1 },
            { "id": "melee19", "level_interval": [10, 100] }
        ],
        "skills": [
            { "id": "Spark", "level_interval": [1, 39], "support_skills": ["Pierce"] },
            { "id": "Comet", "level_interval": [40, 100], "support_skills": ["Pierce", "Fork"] }
        ],
        "inventory_slots": [{ "inventory_id": "Weapon1", "level_interval": [40, 100] }]
    }));

    let change_counts = build.changing_levels(&WithoutTheTree).change_counts;

    // At 10, the passives shared and those of set I, two groups; at 40, Comet comes with its
    // supports, Spark goes with its own, and a hint comes.
    assert_eq!(
        change_counts,
        [
            LevelChangeCount {
                level: 10,
                change_count: 2
            },
            LevelChangeCount {
                level: 40,
                change_count: 3
            }
        ]
    );
}

#[test]
fn the_passives_of_an_ascendancy_taken_beside_others_count_one_change_more_and_make_no_marker() {
    let build = build(json!({
        "passives": [
            "strength89",
            { "id": "shared1", "level_interval": [10, 100] },
            { "id": "Deadeye1", "level_interval": [10, 100] },
            { "id": "Deadeye2", "level_interval": [20, 100] }
        ]
    }));
    let count = |level, change_count| LevelChangeCount {
        level,
        change_count,
    };

    let along_the_tree = build.changing_levels(&AscendancyIds(&["Deadeye1", "Deadeye2"]));
    let without_the_tree = build.changing_levels(&WithoutTheTree);

    assert_eq!(along_the_tree.change_counts, [count(10, 2), count(20, 1)]);
    assert_eq!(without_the_tree.change_counts, [count(10, 1), count(20, 1)]);
    assert_eq!(along_the_tree.markers, Vec::<u32>::new());
}

#[test]
fn nothing_changes_at_the_lowest_level_a_build_covers() {
    let build = build(json!({
        "passives": [{ "id": "strength89", "level_interval": [65, 100] }],
        "skills": [
            { "id": "Spark", "level_interval": [65, 89] },
            { "id": "Comet", "level_interval": [90, 100] }
        ]
    }));

    assert_eq!(build.changing_levels(&WithoutTheTree).markers, [90]);
}

#[test]
fn a_build_that_is_the_same_at_every_level_has_no_change_and_no_marker() {
    let snapshot = build(json!({
        "passives": ["strength89", { "id": "melee17", "level_interval": [0, 100] }],
        "skills": [{ "id": "Spark", "support_skills": ["Pierce"] }],
        "inventory_slots": [{ "inventory_id": "Weapon1", "unique_name": "Blackflame" }]
    }));

    assert_eq!(snapshot.changes_by_level(&WithoutTheTree), []);
    assert_eq!(
        snapshot.changing_levels(&WithoutTheTree).markers,
        [] as [u32; 0]
    );
    assert!(snapshot.changing_levels(&WithoutTheTree).is_snapshot());
}

#[test]
fn a_build_that_only_takes_passives_along_its_levels_is_no_snapshot_though_it_has_no_marker() {
    let build = build(json!({
        "passives": ["strength89", { "id": "melee17", "level_interval": [10, 100] }],
        "skills": [{ "id": "Spark" }]
    }));

    assert_eq!(
        build.changing_levels(&WithoutTheTree).markers,
        [] as [u32; 0]
    );
    assert!(!build.changing_levels(&WithoutTheTree).is_snapshot());
}

#[test]
fn a_build_whose_entries_stop_and_start_again_the_same_or_cover_only_late_levels_is_a_snapshot() {
    let again = build(json!({
        "skills": [
            { "id": "Spark", "level_interval": [1, 40] },
            { "id": "Spark", "level_interval": [41, 100] }
        ]
    }));
    let late = build(json!({
        "passives": [{ "id": "melee17", "level_interval": [65, 100] }],
        "skills": [{ "id": "Comet", "level_interval": [65, 100] }]
    }));

    assert!(again.changing_levels(&WithoutTheTree).is_snapshot());
    assert!(late.changing_levels(&WithoutTheTree).is_snapshot());
}

#[test]
fn a_build_that_changes_only_at_its_highest_level_is_no_snapshot() {
    let build = build(json!({
        "skills": [
            { "id": "Spark", "level_interval": [1, 99] },
            { "id": "Comet", "level_interval": [100, 100] }
        ]
    }));

    assert!(!build.changing_levels(&WithoutTheTree).is_snapshot());
}

#[test]
fn a_change_at_the_highest_level_of_a_build_is_a_marker() {
    let build = build(json!({
        "skills": [
            { "id": "Spark", "level_interval": [1, 99] },
            { "id": "Comet", "level_interval": [100, 100] }
        ]
    }));

    assert_eq!(build.changing_levels(&WithoutTheTree).markers, [100]);
}

#[test]
fn the_changes_of_a_build_are_those_of_every_level_compared_with_the_one_before() {
    let builds = [
        Build::read(include_str!("../../tests/builds/every-field.build")).unwrap(),
        build(json!({
            "passives": [
                "strength89",
                { "id": "melee17", "level_interval": [10, 64], "weapon_set": 1 },
                { "id": "melee18", "level_interval": 41 },
                { "id": "melee19", "level_interval": [100, 100] }
            ],
            "skills": [
                { "id": "Spark", "level_interval": [2, 22], "support_skills": [
                    { "id": "FromTheStart", "level_interval": [1, 100] },
                    { "id": "Early", "level_interval": [1, 9] },
                    { "id": "Late", "level_interval": [15, 30] }
                ] },
                { "id": "Comet", "support_skills": [{ "id": "Pierce", "level_interval": [50, 99] }] },
                { "id": "Never", "level_interval": [30, 20] }
            ],
            "inventory_slots": [
                { "inventory_id": "Weapon1", "level_interval": [1, 1], "additional_text": "Any wand" },
                { "inventory_id": "Weapon1", "level_interval": [2, 100], "additional_text": "A better wand" },
                { "inventory_id": "Ring1", "level_interval": [0, 98], "unique_name": "Dream Fragments" }
            ]
        })),
    ];

    for build in &builds {
        let every_level = changes_of_the_whole_build(build, &WithoutTheTree);
        assert_eq!(build.changes_by_level(&WithoutTheTree), every_level);
        assert!(every_level.len() > 2);
    }
}

/// Numbers that look drawn at random, the same at every run.
struct Draws(u64);

impl Draws {
    /// A number below `bound` (xorshift, of Marsaglia).
    fn below(&mut self, bound: u64) -> u64 {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 7;
        self.0 ^= self.0 << 17;
        self.0 % bound
    }

    fn one_of(&mut self, choices: &[Value]) -> Value {
        let choice = usize::try_from(self.below(choices.len() as u64)).unwrap();
        choices[choice].clone()
    }

    /// A list of fewer than `bound` values, each written by `value`.
    fn list_of(&mut self, bound: u64, value: impl Fn(&mut Self) -> Value) -> Value {
        (0..self.below(bound)).map(|_| value(self)).collect()
    }

    /// A `level_interval` among a few low levels, so that the entries meet: left out, a single
    /// level, or two levels, the first sometimes above the second.
    fn interval(&mut self) -> Value {
        let level = |draws: &mut Self| draws.below(7);
        match self.below(4) {
            0 => Value::Null,
            1 => json!(level(self)),
            _ => json!([level(self), level(self)]),
        }
    }

    /// An entry of a few fields, each drawn among its choices; one left out when it is null.
    fn entry(&mut self, fields: &[(&str, &[Value])]) -> Map<String, Value> {
        let mut entry = Map::new();
        for (name, choices) in fields {
            entry.insert((*name).to_owned(), self.one_of(choices));
        }
        entry.insert("level_interval".to_owned(), self.interval());
        entry.retain(|_, value| !value.is_null());
        entry
    }

    /// A build of a few entries that share a few ids, notes and levels: its things come, go,
    /// come back and are listed twice.
    fn build(&mut self) -> Build {
        let note = [json!(null), json!("a note"), json!("another")];
        let passives = self.list_of(6, |draws| {
            let passive = draws.entry(&[
                ("id", &[json!("p1"), json!("p2"), json!("p3")]),
                ("weapon_set", &[json!(null), json!(1), json!(2)]),
                ("additional_text", &note),
            ]);
            Value::Object(passive)
        });
        let skills = self.list_of(6, |draws| {
            let mut skill = draws.entry(&[
                ("id", &[json!("s1"), json!("s2"), json!("s3")]),
                ("additional_text", &note),
            ]);
            let supports = draws.list_of(4, |draws| {
                let support = draws.entry(&[
                    ("id", &[json!("u1"), json!("u2")]),
                    ("additional_text", &note),
                ]);
                Value::Object(support)
            });
            skill.insert("support_skills".to_owned(), supports);
            Value::Object(skill)
        });
        let hints = self.list_of(6, |draws| {
            let hint = draws.entry(&[
                ("inventory_id", &[json!("Weapon1"), json!("Ring1")]),
                ("unique_name", &[json!(null), json!(null), json!("Unique")]),
                (
                    "additional_text",
                    &[json!(null), json!("A wand"), json!("A wand\nIts text")],
                ),
            ]);
            Value::Object(hint)
        });
        build(json!({ "passives": passives, "skills": skills, "inventory_slots": hints }))
    }
}

/// The kind of a change, to count the kinds a series of builds goes through.
fn kind(change: &Change) -> &'static str {
    match change {
        Change::SkillAdded { .. } => "a skill added",
        Change::SkillRemoved { .. } => "a skill removed",
        Change::SupportAdded(_) => "a support added",
        Change::SupportRemoved(_) => "a support removed",
        Change::PassivesTaken {
            group: PassiveGroup::Ascendancy,
            ..
        } => "passives of an ascendancy taken",
        Change::PassivesTaken {
            group: PassiveGroup::WeaponSet(_),
            ..
        } => "passives taken",
        Change::PassivesGivenBack(_) => "passives given back",
        Change::HintAdded(_) => "a hint added",
        Change::HintReplaced { .. } => "a hint replaced",
        Change::HintRemoved(_) => "a hint removed",
        Change::SkillNoteChanged(_) => "the note of a skill",
        Change::SupportNoteChanged(_) => "the note of a support",
        Change::HintTextChanged(_) => "the text of a hint",
    }
}

/// The passive of an ascendancy among those the builds drawn take, in either weapon set.
const DRAWN_ASCENDANCY: AscendancyIds = AscendancyIds(&["p3"]);

#[test]
fn the_changes_read_from_what_turns_at_a_level_are_those_of_the_whole_build() {
    let mut draws = Draws(0x9E37_79B9_7F4A_7C15);
    let mut kinds = BTreeSet::new();

    for _ in 0..1000 {
        let build = draws.build();
        let by_level = build.changes_by_level(&DRAWN_ASCENDANCY);
        let of_the_whole_build = changes_of_the_whole_build(&build, &DRAWN_ASCENDANCY);
        assert_eq!(by_level, of_the_whole_build, "{build:?}");
        // As they are written, the notes come in the order of the file, which two levels
        // don't compare.
        assert_eq!(
            format!("{by_level:?}"),
            format!("{of_the_whole_build:?}"),
            "{build:?}"
        );
        let changes = by_level.iter().flat_map(|level| &level.changes);
        kinds.extend(changes.map(kind));
    }

    // The builds drawn go through every kind of change, the passives of an ascendancy apart.
    assert_eq!(kinds.len(), 13);
}

/// Whether a build starts or stops to hold `p3`, the passive of an ascendancy, in a weapon set
/// at a level where it holds it in another, at that level and the one before: the case a level
/// read alone must read beside what turns at it (`same_passives_in_the_other_sets`).
fn moves_the_ascendancy_in_a_set_while_held_in_another(build: &Build) -> bool {
    let held_in = |weapon_set, level| {
        build.passive_takings().any(|taking| {
            taking.passive.id == "p3"
                && taking.passive.weapon_set == weapon_set
                && taking.levels.contains(level)
        })
    };
    let covered = build.covered_levels();
    (covered.first() + 1..=covered.last()).any(|level| {
        let moves = |&set: &WeaponSet| held_in(set, level - 1) != held_in(set, level);
        let stays = |&set: &WeaponSet| held_in(set, level - 1) && held_in(set, level);
        // A set that moves doesn't stay: the two are other sets.
        WeaponSet::ALL.iter().any(moves) && WeaponSet::ALL.iter().any(stays)
    })
}

#[test]
fn the_changes_of_a_level_read_alone_are_those_read_with_the_levels_before_it() {
    let mut draws = Draws(0x2545_F491_4F6C_DD1D);
    let mut builds_that_move_the_ascendancy_beside_another_set = 0;

    for _ in 0..1000 {
        let build = draws.build();
        if moves_the_ascendancy_in_a_set_while_held_in_another(&build) {
            builds_that_move_the_ascendancy_beside_another_set += 1;
        }
        let by_level = build.changes_by_level(&DRAWN_ASCENDANCY);
        let each_alone = changes_of_each_level_alone(&build, &DRAWN_ASCENDANCY);
        assert_eq!(each_alone, by_level, "{build:?}");
        assert_eq!(
            format!("{each_alone:?}"),
            format!("{by_level:?}"),
            "{build:?}"
        );
    }

    // The builds drawn reach the case of a passive of an ascendancy held in two sets at once.
    assert!(
        builds_that_move_the_ascendancy_beside_another_set > 0,
        "no build drawn moves the passive of the ascendancy beside another set"
    );
}

#[test]
fn a_level_shows_its_first_changes_and_counts_the_others() {
    let supports: Vec<Value> = (0..CHANGES_SHOWN + 10)
        .map(|number| json!({ "id": format!("S{number}"), "level_interval": [2, 100] }))
        .collect();
    let build = build(json!({
        "passives": ["p"],
        "skills": [{ "id": "Spark", "support_skills": supports }, { "id": "Comet", "level_interval": [2, 100] }]
    }));

    let shown = build.shown_changes_at(2, &WithoutTheTree);
    let all = build.changes_at(2, &WithoutTheTree);
    assert_eq!(all.len(), CHANGES_SHOWN + 11);
    assert_eq!(shown.changes, all[..CHANGES_SHOWN]);
    assert_eq!(shown.more, 11);
    // The skill that comes first, in the order of the categories.
    assert!(matches!(shown.changes[0], Change::SkillAdded { .. }));
}

#[test]
fn a_level_of_as_many_changes_as_shown_counts_none_more() {
    let supports: Vec<Value> = (0..CHANGES_SHOWN)
        .map(|number| json!({ "id": format!("S{number}"), "level_interval": [2, 100] }))
        .collect();
    let build = build(
        json!({ "passives": ["p"], "skills": [{ "id": "Spark", "support_skills": supports }] }),
    );

    let shown = build.shown_changes_at(2, &WithoutTheTree);
    assert_eq!((shown.changes.len(), shown.more), (CHANGES_SHOWN, 0));
    assert_eq!(
        build.shown_changes_at(3, &WithoutTheTree),
        ShownChanges {
            changes: vec![],
            more: 0
        }
    );
}

#[test]
fn nothing_changes_at_a_level_a_build_doesnt_cover() {
    let build = build(json!({
        "skills": [
            { "id": "Spark", "level_interval": [65, 80] },
            { "id": "Comet", "level_interval": [70, 100] }
        ]
    }));

    assert_eq!(
        build.changes_at(70, &WithoutTheTree),
        [Change::SkillAdded {
            skill: held("Comet"),
            supports: vec![]
        }]
    );
    for level in [0, 1, 64, 65, 101, u32::MAX] {
        assert_eq!(build.changes_at(level, &WithoutTheTree), [], "{level}");
    }
}

#[test]
fn the_level_after_an_entry_stops_is_a_marker_when_nothing_starts_there() {
    let build = build(json!({
        "passives": [{ "id": "melee17", "level_interval": [1, 100] }],
        "skills": [{ "id": "Spark", "level_interval": [1, 22] }, "Comet"],
        "inventory_slots": [{ "inventory_id": "Weapon1", "level_interval": [1, 98] }]
    }));

    assert_eq!(build.changing_levels(&WithoutTheTree).markers, [23, 99]);
}

#[test]
fn a_gem_or_a_hint_listed_again_with_the_same_note_while_it_is_held_changes_nothing() {
    let build = build(json!({
        "skills": [
            { "id": "Spark", "level_interval": [1, 10], "additional_text": "Main skill", "support_skills": [
                { "id": "Pierce", "additional_text": "Always" }
            ] },
            { "id": "Spark", "level_interval": [5, 20], "additional_text": "Main skill", "support_skills": [
                { "id": "Pierce", "additional_text": "Always" }
            ] },
            { "id": "Comet", "level_interval": [1, 20] }
        ],
        "inventory_slots": [
            { "inventory_id": "Belt1", "level_interval": [1, 10], "additional_text": "Any belt" },
            { "inventory_id": "Belt1", "level_interval": [5, 20], "additional_text": "Any belt" }
        ]
    }));

    assert_eq!(build.changes_by_level(&WithoutTheTree), []);
}

#[test]
fn the_same_notes_carried_by_other_entries_change_nothing() {
    let build = build(json!({
        "skills": [
            { "id": "Spark", "level_interval": [1, 5], "additional_text": "Main skill" },
            { "id": "Spark", "level_interval": [1, 10], "additional_text": "Swap at 10" },
            { "id": "Spark", "level_interval": [6, 10], "additional_text": "Main skill" }
        ]
    }));

    assert_eq!(build.changes_by_level(&WithoutTheTree), []);
}
