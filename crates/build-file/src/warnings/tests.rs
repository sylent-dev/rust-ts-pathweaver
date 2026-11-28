use serde_json::json;

use crate::fixtures::{build, support};
use crate::{
    ChangingLevels, EntryName, EntryWarnings, IgnoredEntry, IgnoredEntryKind, InvalidInterval,
    LevelChangeCount, LevelInterval, LevelRange, MAX_ID_BYTES, MOST_CHANGES_WITHOUT_WARNING,
    SupportOutsideItsSkill,
};

fn level_range(first: u32, last: u32) -> LevelRange {
    LevelRange::between(first, last).unwrap()
}

#[test]
fn a_support_whose_levels_never_meet_those_of_its_skill_is_outside_it() {
    let build = build(json!({
        "skills": [{
            "id": "s",
            "level_interval": [1, 40],
            "support_skills": [
                { "id": "outside", "level_interval": [60, 80] },
                { "id": "meeting_at_one_level", "level_interval": [40, 80] },
                "every_level"
            ]
        }]
    }));

    let support_outside = SupportOutsideItsSkill {
        support: support("outside", "s"),
        support_levels: level_range(60, 80),
        skill_levels: level_range(1, 40),
    };
    assert_eq!(
        build.entry_warnings().supports_outside_their_skill,
        [support_outside]
    );
}

#[test]
fn a_support_or_a_skill_of_levels_invalid_or_ignored_is_no_support_outside_its_skill() {
    let id_too_long = "a".repeat(MAX_ID_BYTES + 1);
    let build = build(json!({
        "skills": [
            {
                "id": "invalid",
                "level_interval": [50, 10],
                "support_skills": [{ "id": "u", "level_interval": [60, 80] }]
            },
            {
                "id": id_too_long,
                "level_interval": [1, 40],
                "support_skills": [{ "id": "u", "level_interval": [60, 80] }]
            },
            {
                "id": "s",
                "level_interval": [1, 40],
                "support_skills": [
                    { "id": "u", "level_interval": [] },
                    { "id": id_too_long, "level_interval": [60, 80] }
                ]
            }
        ]
    }));

    assert_eq!(build.entry_warnings().supports_outside_their_skill, []);
}

#[test]
fn the_warnings_of_the_entries_are_their_invalid_intervals_supports_outside_and_entries_ignored() {
    let id_too_long = "a".repeat(MAX_ID_BYTES + 1);
    let build = build(json!({
        "passives": [{ "id": "strength89", "level_interval": [101, 130] }, id_too_long],
        "skills": [{
            "id": "s",
            "level_interval": [1, 40],
            "support_skills": [{ "id": "u", "level_interval": [60, 80] }]
        }]
    }));

    let interval_written = LevelInterval::Levels(vec![101, 130]);
    let expected_warnings = EntryWarnings {
        invalid_intervals: vec![InvalidInterval {
            entry: EntryName::Passive { id: "strength89" },
            interval: &interval_written,
        }],
        supports_outside_their_skill: vec![SupportOutsideItsSkill {
            support: support("u", "s"),
            support_levels: level_range(60, 80),
            skill_levels: level_range(1, 40),
        }],
        ignored_entries: vec![IgnoredEntry {
            id: &id_too_long,
            entry_kind: IgnoredEntryKind::Passive,
        }],
    };
    assert_eq!(build.entry_warnings(), expected_warnings);
}

#[test]
fn a_build_without_a_warning_has_none() {
    let build = build(json!({
        "passives": ["strength89"],
        "skills": [{ "id": "s", "support_skills": ["u"] }],
        "inventory_slots": [{ "inventory_id": "Weapon1" }]
    }));

    let no_warnings = EntryWarnings {
        invalid_intervals: vec![],
        supports_outside_their_skill: vec![],
        ignored_entries: vec![],
    };
    assert_eq!(build.entry_warnings(), no_warnings);
}

#[test]
fn a_level_of_more_changes_than_the_most_without_warning_is_crowded() {
    let level_change_count = |level, changes| LevelChangeCount { level, changes };
    let changing_levels = ChangingLevels {
        markers: vec![2, 3, 4],
        change_counts: vec![
            level_change_count(2, MOST_CHANGES_WITHOUT_WARNING),
            level_change_count(3, MOST_CHANGES_WITHOUT_WARNING + 1),
            level_change_count(4, 1),
            level_change_count(5, 139_797),
        ],
    };

    let crowded_levels: Vec<LevelChangeCount> = changing_levels.crowded_levels().collect();
    assert_eq!(
        crowded_levels,
        [level_change_count(3, 1001), level_change_count(5, 139_797)]
    );
}

#[test]
fn the_supports_that_come_or_go_at_a_level_count_towards_its_crowding() {
    // 1,000 supports at level 2 alone, which go at level 3 as one more comes: 1,002 entries, under
    // the most a build holds (`MAX_ENTRIES`).
    let mut supports: Vec<_> = (0..MOST_CHANGES_WITHOUT_WARNING)
        .map(|number| json!({ "id": format!("u{number}"), "level_interval": [2, 2] }))
        .collect();
    supports.push(json!({ "id": "v", "level_interval": [3, 100] }));
    let build = build(json!({ "skills": [{ "id": "s", "support_skills": supports }] }));

    let crowded_levels: Vec<LevelChangeCount> = build.changing_levels().crowded_levels().collect();
    let level_3_of_1001_changes = LevelChangeCount {
        level: 3,
        changes: 1001,
    };
    assert_eq!(crowded_levels, [level_3_of_1001_changes]);
}
