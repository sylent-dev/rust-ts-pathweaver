use pathweaver_build_file::MAX_ID_BYTES;
use serde_json::json;

use crate::read::read_file;

/// The warnings of the build of a text, as the page reads them.
fn warnings_of(build: &serde_json::Value) -> serde_json::Value {
    let kept_build = read_file(build.to_string().as_bytes()).unwrap();
    serde_json::to_value(&kept_build.shown_build().warnings).unwrap()
}

/// An interval written as one number, as the page reads it.
fn written_level(level: u32) -> serde_json::Value {
    json!({ "kind": "level", "level": level })
}

/// An interval written as a list, as the page reads it: its first numbers, and whether it holds
/// more.
fn written_levels(first_numbers: &[u32], is_cut: bool) -> serde_json::Value {
    json!({ "kind": "levels", "firstNumbers": first_numbers, "isCut": is_cut })
}

/// An interval written as a list of [`crate::warnings::INTERVAL_NUMBERS_SHOWN`] numbers at most,
/// which crosses whole.
fn written_levels_whole(numbers: &[u32]) -> serde_json::Value {
    written_levels(numbers, false)
}

/// An interval written as a longer list, which crosses cut after `first_numbers`.
fn written_levels_cut_after(first_numbers: &[u32]) -> serde_json::Value {
    written_levels(first_numbers, true)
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

    let gloves_hint =
        json!({ "slot": "Gloves", "item": { "kind": "unique", "name": "Doryani's Fist" } });
    assert_eq!(
        warnings_of(&build)["invalidIntervals"],
        json!([
            { "entry": { "kind": "passive", "id": "dexterity46" }, "interval": written_level(130) },
            { "entry": { "kind": "skill", "id": "s" }, "interval": written_levels_whole(&[50, 10]) },
            { "entry": { "kind": "support", "id": "u", "skill": "s" }, "interval": written_levels_whole(&[]) },
            { "entry": { "kind": "hint", "hint": gloves_hint }, "interval": written_levels_whole(&[1, 50, 100]) }
        ])
    );
}

#[test]
fn an_interval_of_more_than_three_numbers_crosses_cut_after_them() {
    let levels_1_to_100_000: Vec<u32> = (1..=100_000).collect();
    let build = json!({
        "name": "Warned",
        "passives": [{ "id": "p", "level_interval": levels_1_to_100_000 }, { "id": "q", "level_interval": [1, 2, 3, 4] }]
    });

    let invalid_intervals = &warnings_of(&build)["invalidIntervals"];
    assert_eq!(
        invalid_intervals[0]["interval"],
        written_levels_cut_after(&[1, 2, 3])
    );
    assert_eq!(
        invalid_intervals[1]["interval"],
        written_levels_cut_after(&[1, 2, 3])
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
            "supportLevels": { "first": 60, "last": 80 },
            "skillLevels": { "first": 1, "last": 40 }
        }])
    );
}

#[test]
fn an_entry_ignored_crosses_with_the_start_of_its_id_never_its_whole_id() {
    let id_too_long = format!("Metadata/Items/Gems/SkillGem{}", "A".repeat(200 * 1024));
    let build = json!({
        "name": "Warned",
        "passives": [id_too_long],
        "skills": [
            { "id": id_too_long, "support_skills": ["u", "v"] },
            { "id": "s", "support_skills": [id_too_long] }
        ],
        "inventory_slots": [
            { "inventory_id": id_too_long },
            { "inventory_id": "Weapon1", "unique_name": id_too_long }
        ]
    });

    let id_start = format!("SkillGem{}", "A".repeat(MAX_ID_BYTES - 28));
    let id_length_in_bytes = id_too_long.len();
    assert_eq!(
        warnings_of(&build)["ignoredEntries"],
        json!([
            { "idStart": id_start, "idLengthInBytes": id_length_in_bytes, "entryKind": { "kind": "passive" } },
            { "idStart": id_start, "idLengthInBytes": id_length_in_bytes, "entryKind": { "kind": "skill", "supportCount": 2 } },
            { "idStart": id_start, "idLengthInBytes": id_length_in_bytes, "entryKind": { "kind": "support", "skill": "s" } },
            { "idStart": id_start, "idLengthInBytes": id_length_in_bytes, "entryKind": { "kind": "slot" } },
            { "idStart": id_start, "idLengthInBytes": id_length_in_bytes, "entryKind": { "kind": "unique", "slot": "Weapon1" } }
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
    let id_too_long = format!("Metadata/Items/Gems/SkillGem{}", "A".repeat(100 * 1024));
    let entry_of_an_invalid_interval = |id: &str| json!({ "id": id, "level_interval": [50, 10] });
    let build = json!({
        "name": "Warned",
        "passives": [entry_of_an_invalid_interval(&id_too_long)],
        "skills": [
            { "id": id_too_long, "level_interval": [50, 10], "support_skills": [entry_of_an_invalid_interval("u")] },
            { "id": "s", "support_skills": [entry_of_an_invalid_interval(&id_too_long)] }
        ],
        "inventory_slots": [
            { "inventory_id": id_too_long, "level_interval": [] },
            { "inventory_id": "Weapon1", "unique_name": id_too_long, "level_interval": [] }
        ]
    });

    let kept_build = read_file(build.to_string().as_bytes()).unwrap();
    let shown_build_json = serde_json::to_string(kept_build.shown_build()).unwrap();
    // An absence, on the whole view: no field of it, today's or tomorrow's, carries the id whole.
    assert!(!shown_build_json.contains(&id_too_long));
}
