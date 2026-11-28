use pathweaver_build_file::MAX_ID_BYTES;
use serde_json::json;

use crate::read::read_file;

/// The warnings of the build of a text, as the page reads them.
fn warnings_of(build: &serde_json::Value) -> serde_json::Value {
    let kept = read_file(build.to_string().as_bytes()).unwrap();
    serde_json::to_value(&kept.shown_build().warnings).unwrap()
}

#[test]
fn the_entries_of_levels_invalid_cross_with_their_ids_and_their_interval_as_written() {
    let build = json!({
        "name": "Warned",
        "passives": [{ "id": "dexterity46", "level_interval": 130 }],
        "skills": [{
            "id": "s",
            "level_interval": [50, 10],
            "support_skills": [{ "id": "u", "level_interval": [] }]
        }],
        "inventory_slots": [
            { "inventory_id": "Gloves", "unique_name": "Doryani's Fist", "level_interval": [1, 50, 100] }
        ]
    });

    let hint = json!({ "slot": "Gloves", "item": { "kind": "unique", "name": "Doryani's Fist" } });
    assert_eq!(
        warnings_of(&build)["invalidIntervals"],
        json!([
            { "entry": { "kind": "passive", "id": "dexterity46" }, "interval": 130 },
            { "entry": { "kind": "skill", "id": "s" }, "interval": [50, 10] },
            { "entry": { "kind": "support", "id": "u", "skill": "s" }, "interval": [] },
            { "entry": { "kind": "hint", "hint": hint }, "interval": [1, 50, 100] }
        ])
    );
}

#[test]
fn a_support_outside_its_skill_crosses_with_both_their_levels() {
    let build = json!({
        "name": "Warned",
        "skills": [{
            "id": "s",
            "level_interval": [1, 40],
            "support_skills": [{ "id": "u", "level_interval": [60, 80] }]
        }]
    });

    assert_eq!(
        warnings_of(&build)["supportsOutsideTheirSkill"],
        json!([{
            "id": "u",
            "skill": "s",
            "levels": { "first": 60, "last": 80 },
            "skillLevels": { "first": 1, "last": 40 }
        }])
    );
}

#[test]
fn an_entry_ignored_crosses_with_the_start_of_its_id_never_its_whole_id() {
    let too_long = format!("Metadata/Items/Gems/SkillGem{}", "A".repeat(200 * 1024));
    let build = json!({
        "name": "Warned",
        "skills": [
            { "id": too_long, "support_skills": ["u", "v"] },
            { "id": "s", "support_skills": [too_long] }
        ],
        "inventory_slots": [
            { "inventory_id": too_long },
            { "inventory_id": "Weapon1", "unique_name": too_long }
        ]
    });

    let start = format!("SkillGem{}", "A".repeat(MAX_ID_BYTES - 28));
    let bytes = too_long.len();
    assert_eq!(
        warnings_of(&build)["ignored"],
        json!([
            { "idStart": start, "idBytes": bytes, "what": { "kind": "skill", "supports": 2 } },
            { "idStart": start, "idBytes": bytes, "what": { "kind": "support", "skill": "s" } },
            { "idStart": start, "idBytes": bytes, "what": { "kind": "slot" } },
            { "idStart": start, "idBytes": bytes, "what": { "kind": "unique", "slot": "Weapon1" } }
        ])
    );
}

#[test]
fn a_level_of_more_than_a_thousand_changes_crosses_with_its_count() {
    let supports =
        (0..1001).map(|number| json!({ "id": format!("u{number}"), "level_interval": [2, 100] }));
    let build = json!({
        "name": "Warned",
        "skills": [{ "id": "s", "support_skills": supports.collect::<Vec<_>>() }]
    });

    assert_eq!(
        warnings_of(&build)["crowdedLevels"],
        json!([{ "level": 2, "changes": 1001 }])
    );
}

#[test]
fn no_id_ignored_crosses_whole_in_what_the_page_shows_of_a_build() {
    let too_long = format!("Metadata/Items/Gems/SkillGem{}", "A".repeat(100 * 1024));
    let invalid = |id: &str| json!({ "id": id, "level_interval": [50, 10] });
    let build = json!({
        "name": "Warned",
        "passives": [invalid(&too_long)],
        "skills": [
            { "id": too_long, "level_interval": [50, 10], "support_skills": [invalid("u")] },
            { "id": "s", "support_skills": [invalid(&too_long)] }
        ],
        "inventory_slots": [
            { "inventory_id": too_long, "level_interval": [] },
            { "inventory_id": "Weapon1", "unique_name": too_long, "level_interval": [] }
        ]
    });

    let kept = read_file(build.to_string().as_bytes()).unwrap();
    let shown = serde_json::to_string(kept.shown_build()).unwrap();
    // An absence, on the whole view: no field of it, today's or tomorrow's, carries the id whole.
    assert!(!shown.contains(&too_long));
}
