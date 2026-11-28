use serde_json::json;

use super::*;
use crate::markup::{MarkupPiece, MarkupStyle};
use crate::read::read_file;

/// The build of a text, kept as the page keeps it.
fn kept(text: &str) -> KeptBuild {
    read_file(text.as_bytes()).unwrap()
}

#[test]
fn the_changes_of_a_level_cross_with_their_ids_and_their_counts() {
    let build = kept(include_str!(
        "../../../build-file/tests/builds/every-field.build"
    ));

    let at = |level| build.level_changes(level).changes;
    assert_eq!(
        at(30),
        [LevelChange::SupportAdded {
            id: "Metadata/Items/Gems/SupportGemAftershock".to_owned(),
            skill: "Metadata/Items/Gems/SkillGemEarthquake".to_owned(),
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
        assert_eq!(build.level_changes(level).changes, [], "{level}");
    }
}

#[test]
fn each_kind_of_change_crosses_under_its_name_in_javascript() {
    let build = kept(
        &json!({
            "name": "Every change at 10",
            "passives": [
                { "id": "p1", "level_interval": [10, 100], "weapon_set": 2 },
                { "id": "p2", "level_interval": [1, 9] }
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
    let text = |text: &str| {
        json!({
            "kind": "named",
            "text": { "pieces": [{
                "kind": "text",
                "text": text,
                "style": { "isBold": false, "isItalic": false, "isUnderlined": false, "size": null, "colour": null }
            }], "isCut": false }
        })
    };

    assert_eq!(
        serde_json::to_value(build.level_changes(10)).unwrap(),
        json!({ "changes": [
            { "kind": "skillAdded", "id": "B", "supports": 2 },
            { "kind": "skillRemoved", "id": "A" },
            { "kind": "supportAdded", "id": "T", "skill": "C" },
            { "kind": "supportRemoved", "id": "U", "skill": "C" },
            { "kind": "passivesTaken", "weaponSet": "second", "passives": 1 },
            { "kind": "passivesGivenBack", "passives": 1 },
            { "kind": "hintAdded", "hint": { "slot": "Belt1", "item": { "kind": "unique", "name": "Headhunter" } } },
            { "kind": "hintReplaced", "hint": { "slot": "Gloves1", "item": text("New gloves") }, "before": text("Old gloves") },
            { "kind": "hintRemoved", "hint": { "slot": "Ring1", "item": { "kind": "unnamed" } } },
            { "kind": "skillNoteChanged", "id": "D" },
            { "kind": "supportNoteChanged", "id": "V", "skill": "C" },
            { "kind": "hintTextChanged", "hint": { "slot": "Amulet1", "item": { "kind": "unique", "name": "X" } } }
        ] })
    );
}

#[test]
fn the_item_a_hint_names_by_its_text_crosses_with_its_markup() {
    let build = kept(
        r#"{ "name": "A", "passives": ["p"], "inventory_slots": [
            { "inventory_id": "Weapon1", "level_interval": [5, 100], "additional_text": "<b>{Any} mace\nWith a socket" }
        ] }"#,
    );

    let bold = MarkupStyle {
        is_bold: true,
        ..MarkupStyle::default()
    };
    assert_eq!(
        build.level_changes(5).changes,
        [LevelChange::HintAdded {
            hint: SlotHint {
                slot: "Weapon1".to_owned(),
                item: HintedItem::Named {
                    text: MarkupText {
                        pieces: vec![
                            MarkupPiece::Text {
                                text: "Any".to_owned(),
                                style: bold,
                            },
                            MarkupPiece::Text {
                                text: " mace".to_owned(),
                                style: MarkupStyle::default(),
                            },
                        ],
                        is_cut: false,
                    },
                },
            },
        }]
    );
}

#[test]
fn a_skill_that_comes_with_its_supports_crosses_with_their_number_not_their_ids() {
    let supports: Vec<String> = (0..5000).map(|number| format!("S{number}")).collect();
    let build = kept(
        &json!({
            "name": "A",
            "passives": ["p"],
            "skills": [{ "id": "B", "level_interval": [2, 100], "support_skills": supports }]
        })
        .to_string(),
    );

    assert_eq!(
        build.level_changes(2).changes,
        [LevelChange::SkillAdded {
            id: "B".to_owned(),
            supports: 5000,
        }]
    );
}
