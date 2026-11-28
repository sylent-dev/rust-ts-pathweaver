use serde_json::json;

use crate::fixtures::{build, support};
use crate::{
    ChangingLevels, EntryName, EntryWarnings, IgnoredEntry, IgnoredWhat, InvalidInterval,
    LevelChangeCount, LevelInterval, LevelRange, MAX_ID_BYTES, MOST_CHANGES_WITHOUT_WARNING,
    SupportOutsideItsSkill,
};

fn levels(first: u32, last: u32) -> LevelRange {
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

    let outside = SupportOutsideItsSkill {
        support: support("outside", "s"),
        levels: levels(60, 80),
        skill_levels: levels(1, 40),
    };
    assert_eq!(
        build.entry_warnings().supports_outside_their_skill,
        [outside]
    );
}

#[test]
fn a_support_or_a_skill_of_levels_invalid_or_ignored_is_no_support_outside_its_skill() {
    let too_long = "a".repeat(MAX_ID_BYTES + 1);
    let build = build(json!({
        "skills": [
            {
                "id": "invalid",
                "level_interval": [50, 10],
                "support_skills": [{ "id": "u", "level_interval": [60, 80] }]
            },
            {
                "id": too_long,
                "level_interval": [1, 40],
                "support_skills": [{ "id": "u", "level_interval": [60, 80] }]
            },
            {
                "id": "s",
                "level_interval": [1, 40],
                "support_skills": [
                    { "id": "u", "level_interval": [] },
                    { "id": too_long, "level_interval": [60, 80] }
                ]
            }
        ]
    }));

    assert_eq!(build.entry_warnings().supports_outside_their_skill, []);
}

#[test]
fn the_warnings_of_the_entries_are_their_invalid_intervals_supports_outside_and_entries_ignored() {
    let too_long = "a".repeat(MAX_ID_BYTES + 1);
    let build = build(json!({
        "passives": [{ "id": "strength89", "level_interval": [101, 130] }, too_long],
        "skills": [{
            "id": "s",
            "level_interval": [1, 40],
            "support_skills": [{ "id": "u", "level_interval": [60, 80] }]
        }]
    }));

    let interval = LevelInterval::Levels(vec![101, 130]);
    let warnings = EntryWarnings {
        invalid_intervals: vec![InvalidInterval {
            entry: EntryName::Passive { id: "strength89" },
            interval: &interval,
        }],
        supports_outside_their_skill: vec![SupportOutsideItsSkill {
            support: support("u", "s"),
            levels: levels(60, 80),
            skill_levels: levels(1, 40),
        }],
        ignored: vec![IgnoredEntry {
            id: &too_long,
            what: IgnoredWhat::Passive,
        }],
    };
    assert_eq!(build.entry_warnings(), warnings);
}

#[test]
fn a_build_without_a_warning_has_none() {
    let build = build(json!({
        "passives": ["strength89"],
        "skills": [{ "id": "s", "support_skills": ["u"] }],
        "inventory_slots": [{ "inventory_id": "Weapon1" }]
    }));

    let none = EntryWarnings {
        invalid_intervals: vec![],
        supports_outside_their_skill: vec![],
        ignored: vec![],
    };
    assert_eq!(build.entry_warnings(), none);
}

#[test]
fn a_level_of_more_changes_than_the_most_without_warning_is_crowded() {
    let count = |level, changes| LevelChangeCount { level, changes };
    let changing = ChangingLevels {
        markers: vec![2, 3, 4],
        change_counts: vec![
            count(2, MOST_CHANGES_WITHOUT_WARNING),
            count(3, MOST_CHANGES_WITHOUT_WARNING + 1),
            count(4, 1),
            count(5, 139_797),
        ],
    };

    let crowded: Vec<LevelChangeCount> = changing.crowded_levels().collect();
    assert_eq!(crowded, [count(3, 1001), count(5, 139_797)]);
}

#[test]
fn the_supports_that_come_at_a_level_count_towards_its_crowding() {
    let supports_from_level = |level: u32, supports: usize| {
        let ids = (0..supports).map(
            |number| json!({ "id": format!("u{level}-{number}"), "level_interval": [level, 100] }),
        );
        ids.collect::<Vec<_>>()
    };
    let mut supports = supports_from_level(2, MOST_CHANGES_WITHOUT_WARNING);
    supports.extend(supports_from_level(3, MOST_CHANGES_WITHOUT_WARNING + 1));
    let build = build(json!({ "skills": [{ "id": "s", "support_skills": supports }] }));

    let crowded: Vec<LevelChangeCount> = build.changing_levels().crowded_levels().collect();
    let level_3 = LevelChangeCount {
        level: 3,
        changes: 1001,
    };
    assert_eq!(crowded, [level_3]);
}
