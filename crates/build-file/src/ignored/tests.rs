use serde_json::{Value, json};

use crate::fixtures::{build, held, hint, support};
use crate::{
    Build, HeldTotals, HintItem, IgnoredEntry, IgnoredEntryKind, LevelRange, MAX_ID_BYTES,
    WithoutTheTree,
};

/// An id of `id_length_in_bytes` bytes, as a gem of the game is named.
fn gem_id_of_length_in_bytes(id_length_in_bytes: usize) -> String {
    let gem_folder_and_kind = "Metadata/Items/Gems/SkillGem";
    let name_filling_the_id = "A".repeat(id_length_in_bytes - gem_folder_and_kind.len());
    format!("{gem_folder_and_kind}{name_filling_the_id}")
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
    let hint_by_its_slot = |id: &str| json!({ "inventory_id": id });
    let hint_by_its_unique = |id: &str| json!({ "inventory_id": "Weapon1", "unique_name": id });
    for hint_fields in [hint_by_its_slot, hint_by_its_unique] {
        let build_of_the_longest_id =
            build_of_entries_named(&gem_id_of_length_in_bytes(MAX_ID_BYTES), hint_fields);
        let build_of_an_id_too_long =
            build_of_entries_named(&gem_id_of_length_in_bytes(MAX_ID_BYTES + 1), hint_fields);

        assert_eq!(
            levels_of_each_entry(&build_of_the_longest_id),
            [Some(LevelRange::ALL); 4]
        );
        assert_eq!(levels_of_each_entry(&build_of_an_id_too_long), [None; 4]);
    }
}

#[test]
fn the_length_of_an_id_is_counted_in_bytes() {
    let longest_id = "é".repeat(MAX_ID_BYTES / 2);
    let id_too_long = "é".repeat(MAX_ID_BYTES / 2 + 1);

    let passive_levels = |id: &str| {
        let build = build(json!({ "passives": [id] }));
        build.passives.get().unwrap().first().unwrap().levels()
    };
    assert_eq!(passive_levels(&longest_id), Some(LevelRange::ALL));
    assert_eq!(passive_levels(&id_too_long), None);
}

#[test]
fn an_entry_ignored_is_held_at_no_level_and_counts_in_no_total() {
    let id_too_long = gem_id_of_length_in_bytes(MAX_ID_BYTES + 1);
    let build = build(json!({
        "passives": [id_too_long, "strength89"],
        "skills": [id_too_long, { "id": "s", "support_skills": [id_too_long, "u"] }],
        "inventory_slots": [
            { "inventory_id": id_too_long },
            { "inventory_id": "Weapon1", "unique_name": id_too_long },
            { "inventory_id": "Gloves", "unique_name": "Doryani's Fist" }
        ]
    }));

    let held_at_level_1 = build.at_level(1);
    let passive_ids: Vec<&str> = (held_at_level_1.passives.iter())
        .map(|held| held.what.id)
        .collect();
    assert_eq!(passive_ids, ["strength89"]);
    assert_eq!(held_at_level_1.skills, [held("s")]);
    assert_eq!(held_at_level_1.supports, [held(support("u", "s"))]);
    let gloves_hint = hint("Gloves", HintItem::Unique("Doryani's Fist"));
    assert_eq!(held_at_level_1.hints, [held(gloves_hint)]);
    let expected_totals = HeldTotals {
        passives: 1,
        skills: 1,
        supports: 1,
        hints: 1,
    };
    assert_eq!(build.held_totals(), expected_totals);
}

#[test]
fn a_skill_ignored_takes_its_supports_with_it() {
    let id_too_long = gem_id_of_length_in_bytes(MAX_ID_BYTES + 1);
    let build = build(json!({
        "skills": [{ "id": id_too_long, "support_skills": ["u", "v"] }, "s"]
    }));

    assert_eq!(build.at_level(1).supports, []);
    assert_eq!(build.held_totals().supports, 0);
}

#[test]
fn an_entry_ignored_covers_no_level_and_changes_nothing() {
    let id_too_long = gem_id_of_length_in_bytes(MAX_ID_BYTES + 1);
    let build = build(json!({
        "passives": [
            { "id": id_too_long, "level_interval": [1, 10] },
            { "id": "strength89", "level_interval": [50, 100] }
        ],
        "skills": [{ "id": id_too_long, "level_interval": [60, 70], "support_skills": ["u"] }],
        "inventory_slots": [{ "inventory_id": id_too_long, "level_interval": [80, 90] }]
    }));

    let covered_levels = build.covered_levels();
    assert_eq!((covered_levels.first(), covered_levels.last()), (50, 100));
    let changing_levels = build.changing_levels(&WithoutTheTree);
    assert_eq!(changing_levels.markers, Vec::<u32>::new());
    assert!(changing_levels.is_snapshot());
}

#[test]
fn an_entry_ignored_is_no_invalid_interval_nor_are_the_supports_of_a_skill_ignored() {
    let id_too_long = gem_id_of_length_in_bytes(MAX_ID_BYTES + 1);
    let build = build(json!({
        "passives": [{ "id": id_too_long, "level_interval": [50, 10] }],
        "skills": [
            { "id": id_too_long, "support_skills": [{ "id": "u", "level_interval": [50, 10] }] },
            { "id": "s", "support_skills": [{ "id": id_too_long, "level_interval": [50, 10] }] }
        ],
        "inventory_slots": [
            { "inventory_id": id_too_long, "level_interval": [] },
            { "inventory_id": "Weapon1", "unique_name": id_too_long, "level_interval": [] }
        ]
    }));

    assert_eq!(build.invalid_intervals(), []);
}

#[test]
fn an_entry_ignored_is_written_back_as_it_was_read() {
    let id_too_long = gem_id_of_length_in_bytes(MAX_ID_BYTES + 1);
    let build_json = json!({
        "name": "A build",
        "passives": [id_too_long],
        "skills": [{ "id": id_too_long, "support_skills": ["u"] }],
        "inventory_slots": [{ "inventory_id": "Weapon1", "unique_name": id_too_long }]
    });

    let build = Build::read(&build_json.to_string()).unwrap();
    let written_back: Value = serde_json::from_str(&build.write()).unwrap();
    assert_eq!(written_back, build_json);
}

#[test]
fn the_entries_ignored_are_listed_in_the_order_of_the_file_a_skill_with_its_supports() {
    let id_too_long = gem_id_of_length_in_bytes(MAX_ID_BYTES + 1);
    let longer_id_too_long = format!("{id_too_long}B");
    let build = build(json!({
        "passives": ["strength89", id_too_long],
        "skills": [
            { "id": id_too_long, "support_skills": ["u", longer_id_too_long] },
            { "id": "s", "support_skills": ["u", longer_id_too_long] }
        ],
        "inventory_slots": [
            { "inventory_id": "Gloves" },
            { "inventory_id": id_too_long, "unique_name": longer_id_too_long },
            { "inventory_id": "Weapon1", "unique_name": longer_id_too_long }
        ]
    }));

    let ignored_entry = |id, entry_kind| IgnoredEntry { id, entry_kind };
    assert_eq!(
        build.ignored_entries().collect::<Vec<_>>(),
        [
            ignored_entry(&id_too_long, IgnoredEntryKind::Passive),
            ignored_entry(&id_too_long, IgnoredEntryKind::Skill { support_count: 2 }),
            ignored_entry(
                &longer_id_too_long,
                IgnoredEntryKind::Support { skill: "s" }
            ),
            ignored_entry(&id_too_long, IgnoredEntryKind::Slot),
            ignored_entry(
                &longer_id_too_long,
                IgnoredEntryKind::Unique { slot: "Weapon1" }
            ),
        ]
    );
}

/// The start of an id ignored, of a passive.
fn id_start_of(id: &str) -> &str {
    let ignored_entry = IgnoredEntry {
        id,
        entry_kind: IgnoredEntryKind::Passive,
    };
    ignored_entry.id_start()
}

#[test]
fn the_start_of_an_id_ignored_is_its_part_past_its_last_slash_among_its_first_bytes() {
    let gem_id = format!("Metadata/Items/Gems/SkillGem{}", "A".repeat(500));
    let slash_past_the_bound = format!("Metadata/{}/Gems/SkillGemA", "B".repeat(MAX_ID_BYTES));
    let a_character_across_the_bound = format!("{}é", "a".repeat(MAX_ID_BYTES - 1));
    let id_ending_with_a_slash = format!("{}/", "a".repeat(MAX_ID_BYTES - 1));

    assert_eq!(
        id_start_of(&gem_id),
        format!("SkillGem{}", "A".repeat(MAX_ID_BYTES - 28))
    );
    assert_eq!(
        id_start_of(&slash_past_the_bound),
        "B".repeat(MAX_ID_BYTES - 9)
    );
    assert_eq!(
        id_start_of(&a_character_across_the_bound),
        "a".repeat(MAX_ID_BYTES - 1)
    );
    assert_eq!(id_start_of(&id_ending_with_a_slash), id_ending_with_a_slash);
}

#[test]
fn the_start_of_a_short_id_is_its_end_as_the_page_names_it() {
    // The cases of `idEnd` in the page (web/src/lib/warnings/warning-lines.spec.ts), the same rule.
    assert_eq!(
        [
            id_start_of("Metadata/Items/Gems/SkillGemBoneshatter"),
            id_start_of("dexterity46"),
            id_start_of("Metadata/"),
            id_start_of(""),
        ],
        ["SkillGemBoneshatter", "dexterity46", "Metadata/", ""]
    );
}
