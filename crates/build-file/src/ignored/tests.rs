use serde_json::{Value, json};

use crate::fixtures::{build, held, hint, support};
use crate::{Build, HeldTotals, HintItem, LevelRange, MAX_ID_BYTES};

/// An id of `bytes` bytes, as a gem of the game is named.
fn id_of(bytes: usize) -> String {
    let start = "Metadata/Items/Gems/SkillGem";
    format!("{start}{}", "A".repeat(bytes - start.len()))
}

/// The levels of the entries of a build of [`build_of_entries_named`]: its passive, its skill,
/// the support of its other skill and its hint.
fn levels_of_each_entry(build: &Build) -> [Option<LevelRange>; 4] {
    let skills = build.skills.get().unwrap();
    let support = skills.first().unwrap().supports().first().unwrap();
    [
        build.passives.get().unwrap().first().unwrap().levels(),
        skills.get(1).unwrap().levels(),
        support.levels(),
        build
            .inventory_slots
            .get()
            .unwrap()
            .first()
            .unwrap()
            .levels(),
    ]
}

/// A build of one entry of each kind named by `id`: a passive, a skill, a support on a skill of
/// a short id, a hint by its slot or its unique.
fn build_of_entries_named(id: &str, hint_fields: impl Fn(&str) -> Value) -> Build {
    build(json!({
        "passives": [id],
        "skills": [{ "id": "s", "support_skills": [id] }, id],
        "inventory_slots": [hint_fields(id)]
    }))
}

#[test]
fn an_entry_of_an_id_of_the_longest_length_applies_and_one_a_byte_longer_is_ignored() {
    let slot = |id: &str| json!({ "inventory_id": id });
    let unique = |id: &str| json!({ "inventory_id": "Weapon1", "unique_name": id });
    for hint_fields in [slot, unique] {
        let longest = build_of_entries_named(&id_of(MAX_ID_BYTES), hint_fields);
        let too_long = build_of_entries_named(&id_of(MAX_ID_BYTES + 1), hint_fields);

        assert_eq!(levels_of_each_entry(&longest), [Some(LevelRange::ALL); 4]);
        assert_eq!(levels_of_each_entry(&too_long), [None; 4]);
    }
}

#[test]
fn the_length_of_an_id_is_counted_in_bytes() {
    let longest = "é".repeat(MAX_ID_BYTES / 2);
    let too_long = "é".repeat(MAX_ID_BYTES / 2 + 1);

    let passive_levels = |id: &str| {
        let build = build(json!({ "passives": [id] }));
        build.passives.get().unwrap().first().unwrap().levels()
    };
    assert_eq!(passive_levels(&longest), Some(LevelRange::ALL));
    assert_eq!(passive_levels(&too_long), None);
}

#[test]
fn an_entry_ignored_is_held_at_no_level_and_counts_in_no_total() {
    let too_long = id_of(MAX_ID_BYTES + 1);
    let build = build(json!({
        "passives": [too_long, "strength89"],
        "skills": [too_long, { "id": "s", "support_skills": [too_long, "u"] }],
        "inventory_slots": [
            { "inventory_id": too_long },
            { "inventory_id": "Weapon1", "unique_name": too_long },
            { "inventory_id": "Gloves", "unique_name": "Doryani's Fist" }
        ]
    }));

    let at_level = build.at_level(1);
    let passives: Vec<&str> = at_level.passives.iter().map(|held| held.what.id).collect();
    assert_eq!(passives, ["strength89"]);
    assert_eq!(at_level.skills, [held("s")]);
    assert_eq!(at_level.supports, [held(support("u", "s"))]);
    let gloves = hint("Gloves", HintItem::Unique("Doryani's Fist"));
    assert_eq!(at_level.hints, [held(gloves)]);
    let totals = HeldTotals {
        passives: 1,
        skills: 1,
        supports: 1,
        hints: 1,
    };
    assert_eq!(build.held_totals(), totals);
}

#[test]
fn a_skill_ignored_takes_its_supports_with_it() {
    let too_long = id_of(MAX_ID_BYTES + 1);
    let build = build(json!({
        "skills": [{ "id": too_long, "support_skills": ["u", "v"] }, "s"]
    }));

    assert_eq!(build.at_level(1).supports, []);
    assert_eq!(build.held_totals().supports, 0);
}

#[test]
fn an_entry_ignored_covers_no_level_and_changes_nothing() {
    let too_long = id_of(MAX_ID_BYTES + 1);
    let build = build(json!({
        "passives": [
            { "id": too_long, "level_interval": [1, 10] },
            { "id": "strength89", "level_interval": [50, 100] }
        ],
        "skills": [{ "id": too_long, "level_interval": [60, 70], "support_skills": ["u"] }],
        "inventory_slots": [{ "inventory_id": too_long, "level_interval": [80, 90] }]
    }));

    let covered = build.covered_levels();
    assert_eq!((covered.first(), covered.last()), (50, 100));
    let changing = build.changing_levels();
    assert_eq!(changing.markers, Vec::<u32>::new());
    assert!(changing.is_snapshot());
}

#[test]
fn an_entry_ignored_is_no_invalid_interval_nor_are_the_supports_of_a_skill_ignored() {
    let too_long = id_of(MAX_ID_BYTES + 1);
    let build = build(json!({
        "passives": [{ "id": too_long, "level_interval": [50, 10] }],
        "skills": [{
            "id": too_long,
            "support_skills": [{ "id": "u", "level_interval": [50, 10] }]
        }],
        "inventory_slots": [{ "inventory_id": too_long, "level_interval": [] }]
    }));

    assert_eq!(build.invalid_intervals(), []);
}

#[test]
fn an_entry_ignored_is_written_back_as_it_was_read() {
    let too_long = id_of(MAX_ID_BYTES + 1);
    let file = json!({
        "name": "A build",
        "passives": [too_long],
        "skills": [{ "id": too_long, "support_skills": ["u"] }],
        "inventory_slots": [{ "inventory_id": "Weapon1", "unique_name": too_long }]
    });

    let build = Build::read(&file.to_string()).unwrap();
    let written: Value = serde_json::from_str(&build.write()).unwrap();
    assert_eq!(written, file);
}
