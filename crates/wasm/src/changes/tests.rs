use serde_json::json;

use super::*;
use crate::fixtures::{kept, kept_json, plain_note, style_json};
use crate::kept_build::KeptBuild;
use crate::kept_tree::KeptTree;
use crate::markup::note_markup;

#[test]
fn the_changes_of_a_level_cross_with_their_ids_and_their_counts() {
    let build = kept(include_str!(
        "../../../build-file/tests/builds/every-field.build"
    ));

    let at = |level| build.shown_changes(level).changes;
    assert_eq!(
        at(30),
        [LevelChange::SupportAdded {
            id: "Metadata/Items/Gems/SupportGemAftershock".to_owned(),
            skill: "Metadata/Items/Gems/SkillGemEarthquake".to_owned(),
            author_notes: ShownAuthorNotes {
                notes: vec![note_markup("From level 30")],
                more: 0,
            },
        }]
    );
    assert_eq!(
        at(40),
        [LevelChange::PassivesTaken {
            group: PassivesGroup::Shared,
            passive_count: 1,
        }]
    );
    assert_eq!(
        at(51),
        [LevelChange::PassivesGivenBack { passive_count: 1 }]
    );
    assert_eq!(
        at(60),
        [LevelChange::HintAdded {
            hint: SlotHint {
                slot: "Ring1".to_owned(),
                item: HintedItem::Unique {
                    name: "Blackflame".to_owned(),
                },
            },
        }]
    );
}

#[test]
fn nothing_crosses_at_a_level_without_a_change_nor_at_one_the_build_doesnt_cover() {
    let build = kept(include_str!(
        "../../../build-file/tests/builds/every-field.build"
    ));

    for level in [0, 1, 2, 31, 100, 101] {
        assert_eq!(build.shown_changes(level).changes, [], "{level}");
    }
}

#[test]
fn each_kind_of_change_crosses_under_its_name_in_javascript() {
    let build = kept_json(&json!({
        "name": "Every change at 10",
        "passives": [
            { "id": "p1", "level_interval": [10, 100], "weapon_set": 2 },
            { "id": "p2", "level_interval": [1, 9] },
            { "id": "p3", "level_interval": [10, 100], "weapon_set": 1 }
        ],
        "skills": [
            { "id": "A", "level_interval": [1, 9] },
            { "id": "B", "level_interval": [10, 100], "support_skills": ["S1", "S2"] },
            { "id": "C", "support_skills": [
                { "id": "T", "level_interval": [10, 100] },
                { "id": "U", "level_interval": [1, 9] },
                { "id": "V", "level_interval": [1, 9], "additional_text": "a" },
                { "id": "V", "level_interval": [10, 100], "additional_text": "b" }
            ] },
            { "id": "D", "level_interval": [1, 9], "additional_text": "x" },
            { "id": "D", "level_interval": [10, 100], "additional_text": "y" }
        ],
        "inventory_slots": [
            { "inventory_id": "Belt1", "level_interval": [10, 100], "unique_name": "Headhunter" },
            { "inventory_id": "Gloves1", "level_interval": [1, 9], "additional_text": "Old gloves" },
            { "inventory_id": "Gloves1", "level_interval": [10, 100], "additional_text": "New gloves" },
            { "inventory_id": "Ring1", "level_interval": [1, 9] },
            { "inventory_id": "Amulet1", "level_interval": [1, 9], "unique_name": "X", "additional_text": "a" },
            { "inventory_id": "Amulet1", "level_interval": [10, 100], "unique_name": "X", "additional_text": "b" }
        ]
    }));
    let named = |name: &str| json!({ "kind": "named", "name": name });
    let notes = |text: &str| json!({ "notes": [plain_note(text)], "more": 0 });
    let none = json!({ "notes": [], "more": 0 });

    assert_eq!(
        serde_json::to_value(build.shown_changes(10)).unwrap(),
        json!({ "more": 0, "changes": [
            { "kind": "skillAdded", "id": "B", "supportCount": 2, "authorNotes": none },
            { "kind": "skillRemoved", "id": "A" },
            { "kind": "supportAdded", "id": "T", "skill": "C", "authorNotes": none },
            { "kind": "supportRemoved", "id": "U", "skill": "C" },
            { "kind": "passivesTaken", "group": "first", "passiveCount": 1 },
            { "kind": "passivesTaken", "group": "second", "passiveCount": 1 },
            { "kind": "passivesGivenBack", "passiveCount": 1 },
            { "kind": "hintAdded", "hint": { "slot": "Belt1", "item": { "kind": "unique", "name": "Headhunter" } } },
            { "kind": "hintReplaced", "hint": { "slot": "Gloves1", "item": named("New gloves") }, "before": named("Old gloves") },
            { "kind": "hintRemoved", "hint": { "slot": "Ring1", "item": { "kind": "unnamed" } } },
            { "kind": "skillNoteChanged", "id": "D", "authorNotes": notes("y") },
            { "kind": "supportNoteChanged", "id": "V", "skill": "C", "authorNotes": notes("b") },
            { "kind": "hintTextChanged", "hint": { "slot": "Amulet1", "item": { "kind": "unique", "name": "X" } } }
        ] })
    );
}

#[test]
fn the_notes_of_a_gem_that_comes_cross_read_in_the_order_of_the_file_each_once() {
    let gold = style_json(&json!({ "kind": "named", "name": "gold" }));
    let build = kept_json(&json!({
        "name": "Notes at 10",
        "skills": [
            { "id": "Old", "level_interval": [1, 100], "support_skills": [
                { "id": "S", "level_interval": [10, 100], "additional_text": " <gold>{Main} " }
            ] },
            { "id": "B", "level_interval": [10, 100], "additional_text": "second" },
            { "id": "B", "level_interval": [10, 50], "additional_text": "first" },
            { "id": "B", "level_interval": [10, 100], "additional_text": "second" },
            { "id": "B", "level_interval": [10, 100], "additional_text": "  " }
        ]
    }));

    assert_eq!(
        serde_json::to_value(build.shown_changes(10)).unwrap()["changes"],
        json!([
            { "kind": "skillAdded", "id": "B", "supportCount": 0, "authorNotes": { "notes": [plain_note("second"), plain_note("first")], "more": 0 } },
            { "kind": "supportAdded", "id": "S", "skill": "Old", "authorNotes": { "notes": [
                { "pieces": [{ "kind": "text", "text": "Main", "style": gold }], "isCut": false }
            ], "more": 0 } }
        ])
    );
}

#[test]
fn a_gem_whose_note_is_taken_off_crosses_as_set_again_without_a_note() {
    let build = kept_json(&json!({
        "name": "Note taken off at 10",
        "skills": [
            { "id": "D", "level_interval": [1, 9], "additional_text": "x" },
            { "id": "D", "level_interval": [10, 100] }
        ]
    }));

    assert_eq!(
        build.shown_changes(10).changes,
        [LevelChange::SkillNoteChanged {
            id: "D".to_owned(),
            author_notes: ShownAuthorNotes {
                notes: vec![],
                more: 0
            },
        }]
    );
}

#[test]
fn a_gem_set_by_every_entry_of_a_file_with_another_note_crosses_its_first_hundred_notes() {
    // A passive from level 1, so that the gem comes at 2: the entries of the file all used.
    let gem_entries = pathweaver_build_file::MAX_ENTRIES - 1;
    let skills: Vec<serde_json::Value> = (0..gem_entries)
        .map(|number| json!({ "id": "B", "level_interval": [2, 100], "additional_text": format!("Note {number}") }))
        .collect();
    let build = kept_json(&json!({ "name": "A", "passives": ["p"], "skills": skills }));

    let changes = build.shown_changes(2).changes;
    let [LevelChange::SkillAdded { author_notes, .. }] = changes.as_slice() else {
        panic!("{changes:?}");
    };
    assert_eq!(
        (
            author_notes.notes.first(),
            author_notes.notes.len(),
            author_notes.more
        ),
        (
            Some(&note_markup("Note 0")),
            pathweaver_build_file::NOTES_SHOWN,
            gem_entries - pathweaver_build_file::NOTES_SHOWN
        )
    );
}

#[test]
fn the_item_a_hint_names_by_its_text_crosses_without_its_markup_and_one_that_shows_nothing_unnamed()
{
    let build = kept(
        r#"{ "name": "A", "passives": ["p"], "inventory_slots": [
            { "inventory_id": "Weapon1", "level_interval": [5, 100], "additional_text": "<b>{Any} mace\nWith a socket" },
            { "inventory_id": "Ring1", "level_interval": [5, 100], "additional_text": "<b>{ }\nA ring" }
        ] }"#,
    );

    let hint = |slot: &str, item| LevelChange::HintAdded {
        hint: SlotHint {
            slot: slot.to_owned(),
            item,
        },
    };
    assert_eq!(
        build.shown_changes(5).changes,
        [
            hint(
                "Weapon1",
                HintedItem::Named {
                    name: "Any mace".to_owned()
                }
            ),
            hint("Ring1", HintedItem::Unnamed),
        ]
    );
}

#[test]
fn a_level_of_many_changes_crosses_its_first_lines_and_the_count_of_the_others() {
    let supports: Vec<String> = (0..1900).map(|number| format!("S{number}")).collect();
    let build = kept_json(&json!({
        "name": "A",
        "skills": [{ "id": "B", "support_skills": ["Late"] }, { "id": "B", "level_interval": [2, 100], "support_skills": supports }]
    }));

    let changes = build.shown_changes(2);
    assert_eq!(
        (changes.changes.len(), changes.more),
        (
            pathweaver_build_file::CHANGES_SHOWN,
            1900 - pathweaver_build_file::CHANGES_SHOWN
        )
    );
    assert_eq!(
        changes.changes.first(),
        Some(&LevelChange::SupportAdded {
            id: "S0".to_owned(),
            skill: "B".to_owned(),
            author_notes: ShownAuthorNotes {
                notes: vec![],
                more: 0,
            },
        })
    );
    assert_eq!(serde_json::to_value(&changes).unwrap()["more"], json!(1700));
}

#[test]
fn a_skill_that_comes_with_its_supports_crosses_with_their_number_not_their_ids() {
    let supports: Vec<String> = (0..1900).map(|number| format!("S{number}")).collect();
    let build = kept_json(&json!({
        "name": "A",
        "passives": ["p"],
        "skills": [{ "id": "B", "level_interval": [2, 100], "support_skills": supports }]
    }));

    assert_eq!(
        build.shown_changes(2).changes,
        [LevelChange::SkillAdded {
            id: "B".to_owned(),
            support_count: 1900,
            author_notes: ShownAuthorNotes {
                notes: vec![],
                more: 0,
            },
        }]
    );
}

/// A tree of a Druid and one passive of its ascendancy, the Oracle.
fn tree_of_a_druid() -> KeptTree {
    KeptTree::read(
        &json!({
            "passives": {
                "start": {"x": 0, "y": 0, "kind": "classStart"},
                "bears1": {"x": 0, "y": 1, "kind": "small"},
                "AscendancyDruid1Small1": {
                    "x": 0, "y": 4, "kind": "small", "ascendancy": "Druid1"
                }
            },
            "links": [{"from": "start", "to": "bears1"}],
            "classes": {"Druid": {"start": "start", "ascendancies": {"Druid1": {}}}}
        })
        .to_string(),
    )
    .unwrap()
}

/// An Oracle that takes at level 10 a passive of every class and one of its ascendancy.
fn oracle_taking_two_passives_at_10() -> KeptBuild {
    kept_json(&json!({
        "name": "An Oracle",
        "ascendancy": "Druid1",
        "passives": [
            "start",
            {"id": "bears1", "level_interval": [10, 100]},
            {"id": "AscendancyDruid1Small1", "level_interval": [10, 100]}
        ]
    }))
}

#[test]
fn along_the_tree_the_passives_of_an_ascendancy_cross_as_a_group_of_their_own() {
    let tree = tree_of_a_druid();
    let build = oracle_taking_two_passives_at_10();

    assert_eq!(
        serde_json::to_value(build.shown_changes_along_the_tree(&tree, 10)).unwrap(),
        json!({
            "changes": [
                {"kind": "passivesTaken", "group": "shared", "passiveCount": 1},
                {"kind": "passivesTaken", "group": "ascendancy", "passiveCount": 1}
            ],
            "more": 0
        })
    );
    // From the file alone, while the page has no tree.
    assert_eq!(
        build.shown_changes(10).changes,
        [LevelChange::PassivesTaken {
            group: PassivesGroup::Shared,
            passive_count: 2,
        }]
    );
}

#[test]
fn along_the_tree_the_levels_count_the_passives_of_an_ascendancy_as_a_change_of_their_own() {
    let tree = tree_of_a_druid();
    let build = oracle_taking_two_passives_at_10();

    assert_eq!(
        serde_json::to_value(build.shown_change_counts_along_the_tree(&tree)).unwrap(),
        json!({ "counts": [{ "level": 10, "changeCount": 2 }] })
    );
    // From the file alone, as the build is read before the tree.
    assert_eq!(
        serde_json::to_value(&build.shown_build().levels.change_counts).unwrap(),
        json!([{ "level": 10, "changeCount": 1 }])
    );
}

#[test]
fn the_counts_along_the_tree_are_read_once_and_given_again() {
    let tree = tree_of_a_druid();
    let build = oracle_taking_two_passives_at_10();

    let first: *const _ = build.shown_change_counts_along_the_tree(&tree);
    let second: *const _ = build.shown_change_counts_along_the_tree(&tree);
    // The same counts kept, not read again.
    assert!(std::ptr::eq(first, second));
}
