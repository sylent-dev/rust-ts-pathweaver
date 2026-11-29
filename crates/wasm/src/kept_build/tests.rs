use serde_json::json;

use super::*;
use crate::read::read_file;

/// The build of a text, kept as the page keeps it.
fn kept(text: &str) -> KeptBuild {
    read_file(text.as_bytes()).unwrap()
}

/// A note without markup, as it crosses the bridge.
fn plain_note(text: &str) -> serde_json::Value {
    let plain = json!({ "isBold": false, "isItalic": false, "isUnderlined": false, "size": null, "colour": null });
    json!({ "pieces": [{ "kind": "text", "text": text, "style": plain }], "isCut": false })
}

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
            weapon_set: LevelWeaponSet::Shared,
            passives: 1,
        }]
    );
    assert_eq!(at(51), [LevelChange::PassivesGivenBack { passives: 1 }]);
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
    let build = kept(
        &json!({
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
        })
        .to_string(),
    );
    let named = |name: &str| json!({ "kind": "named", "name": name });
    let notes = |text: &str| json!({ "notes": [plain_note(text)], "more": 0 });
    let none = json!({ "notes": [], "more": 0 });

    assert_eq!(
        serde_json::to_value(build.shown_changes(10)).unwrap(),
        json!({ "more": 0, "changes": [
            { "kind": "skillAdded", "id": "B", "supports": 2, "authorNotes": none },
            { "kind": "skillRemoved", "id": "A" },
            { "kind": "supportAdded", "id": "T", "skill": "C", "authorNotes": none },
            { "kind": "supportRemoved", "id": "U", "skill": "C" },
            { "kind": "passivesTaken", "weaponSet": "first", "passives": 1 },
            { "kind": "passivesTaken", "weaponSet": "second", "passives": 1 },
            { "kind": "passivesGivenBack", "passives": 1 },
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
    let gold = json!({ "isBold": false, "isItalic": false, "isUnderlined": false, "size": null,
        "colour": { "kind": "named", "name": "gold" } });
    let build = kept(
        &json!({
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
        })
        .to_string(),
    );

    assert_eq!(
        serde_json::to_value(build.shown_changes(10)).unwrap()["changes"],
        json!([
            { "kind": "skillAdded", "id": "B", "supports": 0, "authorNotes": { "notes": [plain_note("second"), plain_note("first")], "more": 0 } },
            { "kind": "supportAdded", "id": "S", "skill": "Old", "authorNotes": { "notes": [
                { "pieces": [{ "kind": "text", "text": "Main", "style": gold }], "isCut": false }
            ], "more": 0 } }
        ])
    );
}

#[test]
fn a_gem_whose_note_is_taken_off_crosses_as_set_again_without_a_note() {
    let build = kept(
        &json!({
            "name": "Note taken off at 10",
            "skills": [
                { "id": "D", "level_interval": [1, 9], "additional_text": "x" },
                { "id": "D", "level_interval": [10, 100] }
            ]
        })
        .to_string(),
    );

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
    let build = kept(&json!({ "name": "A", "passives": ["p"], "skills": skills }).to_string());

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
    let build = kept(
        &json!({
            "name": "A",
            "skills": [{ "id": "B", "support_skills": ["Late"] }, { "id": "B", "level_interval": [2, 100], "support_skills": supports }]
        })
        .to_string(),
    );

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
    let build = kept(
        &json!({
            "name": "A",
            "passives": ["p"],
            "skills": [{ "id": "B", "level_interval": [2, 100], "support_skills": supports }]
        })
        .to_string(),
    );

    assert_eq!(
        build.shown_changes(2).changes,
        [LevelChange::SkillAdded {
            id: "B".to_owned(),
            supports: 1900,
            author_notes: ShownAuthorNotes {
                notes: vec![],
                more: 0,
            },
        }]
    );
}

#[test]
fn the_skills_of_a_level_cross_with_their_supports_their_holds_their_notes_read_and_what_is_new() {
    let plain = json!({ "isBold": false, "isItalic": false, "isUnderlined": false, "size": null, "colour": null });
    let gold = json!({ "isBold": false, "isItalic": false, "isUnderlined": false, "size": null,
        "colour": { "kind": "named", "name": "gold" } });
    let build = kept(
        &json!({
            "name": "Comet at 59",
            "skills": [
                { "id": "Earthquake", "level_interval": [1, 58] },
                { "id": "Comet", "level_interval": [59, 80], "additional_text": " <gold>{Main} skill ", "support_skills": [
                    { "id": "FromTheStart", "level_interval": [1, 100], "additional_text": "Keep it" },
                    { "id": "Late", "level_interval": [70, 100] }
                ] }
            ]
        })
        .to_string(),
    );

    assert_eq!(
        serde_json::to_value(build.shown_skills(59)).unwrap(),
        json!({ "skills": [{
            "id": "Comet",
            "held": { "since": { "kind": "comesAtLevel" }, "until": 80 },
            "note": { "pieces": [
                { "kind": "text", "text": "Main", "style": gold },
                { "kind": "text", "text": " skill", "style": plain }
            ], "isCut": false },
            "isNew": true,
            "supports": [{
                "id": "FromTheStart",
                "held": { "since": { "kind": "comesAtLevel" }, "until": 80 },
                "note": { "pieces": [{ "kind": "text", "text": "Keep it", "style": plain }], "isCut": false },
                "isNew": false
            }]
        }] })
    );
    assert_eq!(
        serde_json::to_value(build.shown_skills(70)).unwrap()["skills"][0]["supports"][1],
        json!({
            "id": "Late",
            "held": { "since": { "kind": "comesAtLevel" }, "until": 80 },
            "note": null,
            "isNew": true
        })
    );
    assert_eq!(
        serde_json::to_value(build.shown_skills(60)).unwrap()["skills"][0]["held"],
        json!({ "since": { "kind": "level", "level": 59 }, "until": 80 })
    );
    assert_eq!(
        serde_json::to_value(build.shown_skills(30)).unwrap()["skills"][0]["held"],
        json!({ "since": { "kind": "theStart" }, "until": 58 })
    );
    assert_eq!(build.shown_skills(101).skills, []);
}
