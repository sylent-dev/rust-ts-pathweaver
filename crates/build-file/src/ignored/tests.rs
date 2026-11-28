use serde_json::{Value, json};

use crate::fixtures::{build, held, hint, support};
use crate::{Build, HeldTotals, HintItem, IgnoredEntry, IgnoredKind, LevelRange, MAX_ID_BYTES};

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
        "skills": [
            { "id": too_long, "support_skills": [{ "id": "u", "level_interval": [50, 10] }] },
            { "id": "s", "support_skills": [{ "id": too_long, "level_interval": [50, 10] }] }
        ],
        "inventory_slots": [
            { "inventory_id": too_long, "level_interval": [] },
            { "inventory_id": "Weapon1", "unique_name": too_long, "level_interval": [] }
        ]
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

#[test]
fn the_entries_ignored_are_listed_in_the_order_of_the_file_a_skill_with_its_supports() {
    let too_long = id_of(MAX_ID_BYTES + 1);
    let other = format!("{too_long}B");
    let build = build(json!({
        "passives": ["strength89", too_long],
        "skills": [
            { "id": too_long, "support_skills": ["u", other] },
            { "id": "s", "support_skills": ["u", other] }
        ],
        "inventory_slots": [
            { "inventory_id": "Gloves" },
            { "inventory_id": too_long, "unique_name": other },
            { "inventory_id": "Weapon1", "unique_name": other }
        ]
    }));

    let ignored = |id, kind| IgnoredEntry { id, kind };
    assert_eq!(
        build.ignored_entries().collect::<Vec<_>>(),
        [
            ignored(&too_long, IgnoredKind::Passive),
            ignored(&too_long, IgnoredKind::Skill { supports: 2 }),
            ignored(&other, IgnoredKind::Support { skill: "s" }),
            ignored(&too_long, IgnoredKind::Slot),
            ignored(&other, IgnoredKind::Unique { slot: "Weapon1" }),
        ]
    );
}

#[test]
fn the_start_of_an_id_ignored_is_its_part_past_its_last_slash_among_its_first_bytes() {
    fn start_of(id: &str) -> &str {
        let entry = IgnoredEntry {
            id,
            kind: IgnoredKind::Passive,
        };
        entry.id_start()
    }
    let gem = format!("Metadata/Items/Gems/SkillGem{}", "A".repeat(500));
    let past_the_bound = format!("Metadata/{}/Gems/SkillGemA", "B".repeat(MAX_ID_BYTES));
    let a_character_across_the_bound = format!("{}é", "a".repeat(MAX_ID_BYTES - 1));
    let a_slash_last = format!("{}/", "a".repeat(MAX_ID_BYTES - 1));

    assert_eq!(
        start_of(&gem),
        format!("SkillGem{}", "A".repeat(MAX_ID_BYTES - 28))
    );
    assert_eq!(start_of(&past_the_bound), "B".repeat(MAX_ID_BYTES - 9));
    assert_eq!(
        start_of(&a_character_across_the_bound),
        "a".repeat(MAX_ID_BYTES - 1)
    );
    assert_eq!(start_of(&a_slash_last), a_slash_last);
}
