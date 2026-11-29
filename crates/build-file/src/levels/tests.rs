use serde_json::json;

use super::*;
use crate::fixtures::{build, hint};
use crate::{HintItem, SupportOnSkill};

fn levels_of_interval(interval: serde_json::Value) -> Option<(u32, u32)> {
    let interval: LevelInterval = serde_json::from_value(interval).unwrap();
    interval
        .range()
        .map(|levels| (levels.first(), levels.last()))
}

#[test]
fn a_list_of_two_levels_covers_from_the_first_to_the_second_both_included() {
    let levels = LevelInterval::Levels(vec![6, 14]).range().unwrap();

    let covered: Vec<u32> = (0..=101).filter(|level| levels.contains(*level)).collect();
    assert_eq!(covered, (6..=14).collect::<Vec<u32>>());
    assert_eq!(levels_of_interval(json!([40, 40])), Some((40, 40)));
}

#[test]
fn a_single_level_covers_from_it_to_the_highest_level() {
    assert_eq!(levels_of_interval(json!(41)), Some((41, 100)));
    assert_eq!(levels_of_interval(json!(100)), Some((100, 100)));
}

#[test]
fn a_level_of_zero_counts_as_the_first_level() {
    assert_eq!(levels_of_interval(json!([0, 100])), Some((1, 100)));
    assert_eq!(levels_of_interval(json!([0, 0])), Some((1, 1)));
    assert_eq!(levels_of_interval(json!(0)), Some((1, 100)));
}

#[test]
fn an_interval_that_ends_above_the_highest_level_stops_at_it() {
    assert_eq!(levels_of_interval(json!([90, 120])), Some((90, 100)));
}

#[test]
fn an_interval_that_covers_no_level_of_a_character_is_invalid() {
    let invalid = [
        json!([50, 10]),
        json!([2, 1]),
        json!([5, 0]),
        json!([101, 130]),
        json!(101),
        json!([]),
        json!([5]),
        json!([1, 50, 100]),
    ];

    for interval in invalid {
        assert_eq!(levels_of_interval(interval.clone()), None, "{interval}");
    }
}

#[test]
fn an_entry_without_an_interval_is_set_for_every_level() {
    let build = build(json!({
        "passives": ["strength89", { "id": "melee17", "level_interval": null }],
        "skills": [{ "id": "Earthquake", "support_skills": ["FastForward"] }],
        "inventory_slots": [{ "inventory_id": "Weapon1" }]
    }));

    let passives: Vec<Option<LevelRange>> = build
        .passives
        .get()
        .unwrap()
        .iter()
        .map(Entry::levels)
        .collect();
    assert_eq!(passives, [Some(LevelRange::ALL), Some(LevelRange::ALL)]);
    let skill = &build.skills.get().unwrap()[0];
    assert_eq!(skill.levels(), Some(LevelRange::ALL));
    assert_eq!(skill.supports()[0].levels(), Some(LevelRange::ALL));
    assert_eq!(
        build.inventory_slots.get().unwrap()[0].levels(),
        Some(LevelRange::ALL)
    );
}

#[test]
fn an_entry_is_set_for_the_levels_of_its_interval_and_for_none_when_it_is_invalid() {
    let build = build(json!({
        "skills": [
            { "id": "Earthquake", "level_interval": [6, 14] },
            { "id": "Boneshatter", "level_interval": [14, 6] }
        ],
        "inventory_slots": [
            { "inventory_id": "Weapon1", "level_interval": 60 },
            { "inventory_id": "Ring1", "level_interval": [1, 2, 3] }
        ]
    }));

    let skills = build.skills.get().unwrap();
    assert_eq!(
        skills[0].levels(),
        LevelInterval::Levels(vec![6, 14]).range()
    );
    assert_eq!(skills[1].levels(), None);
    let hints = build.inventory_slots.get().unwrap();
    assert_eq!(hints[0].levels(), LevelInterval::Level(60).range());
    assert_eq!(hints[1].levels(), None);
}

#[test]
fn the_invalid_intervals_are_listed_with_their_entry_in_the_order_of_the_file() {
    let build = build(json!({
        "passives": [
            "strength89",
            { "id": "melee17", "level_interval": [1, 50] },
            { "id": "melee18", "level_interval": [50, 1] }
        ],
        "skills": [
            {
                "id": "Earthquake",
                "level_interval": [30, 20],
                "support_skills": [
                    { "id": "FastForward", "level_interval": [1, 100] },
                    { "id": "Aftershock", "level_interval": [] }
                ]
            },
            { "id": "Boneshatter", "level_interval": 40 }
        ],
        "inventory_slots": [
            { "inventory_id": "Weapon1", "level_interval": 101 },
            { "inventory_id": "Ring1", "level_interval": [60, 100] },
            { "inventory_id": "Charm1", "additional_text": "Thawing Charm" },
            { "inventory_id": "Charm1", "additional_text": "Golden Charm\nLater", "level_interval": [3] },
            { "inventory_id": "Charm1", "unique_name": "Nascent Hope", "level_interval": [9, 2] },
            { "inventory_id": "Charm1", "level_interval": [8, 2] }
        ]
    }));

    assert_eq!(
        build.invalid_intervals(),
        [
            InvalidInterval {
                entry: EntryName::Passive { id: "melee18" },
                interval: &LevelInterval::Levels(vec![50, 1]),
            },
            InvalidInterval {
                entry: EntryName::Skill { id: "Earthquake" },
                interval: &LevelInterval::Levels(vec![30, 20]),
            },
            InvalidInterval {
                entry: EntryName::Support(SupportOnSkill {
                    id: "Aftershock",
                    skill: "Earthquake"
                }),
                interval: &LevelInterval::Levels(vec![]),
            },
            InvalidInterval {
                entry: EntryName::Hint(hint("Weapon1", HintItem::Unnamed)),
                interval: &LevelInterval::Level(101),
            },
            InvalidInterval {
                entry: EntryName::Hint(hint("Charm1", HintItem::Named("Golden Charm"))),
                interval: &LevelInterval::Levels(vec![3]),
            },
            InvalidInterval {
                entry: EntryName::Hint(hint("Charm1", HintItem::Unique("Nascent Hope"))),
                interval: &LevelInterval::Levels(vec![9, 2]),
            },
            InvalidInterval {
                entry: EntryName::Hint(hint("Charm1", HintItem::Unnamed)),
                interval: &LevelInterval::Levels(vec![8, 2]),
            },
        ]
    );
}

#[test]
fn a_build_without_an_invalid_interval_lists_none() {
    let every_field = include_str!("../../tests/builds/every-field.build");

    assert_eq!(Build::read(every_field).unwrap().invalid_intervals(), []);
}

fn levels_of_build(fields: serde_json::Value) -> (u32, u32) {
    let levels = build(fields).covered_levels();
    (levels.first(), levels.last())
}

#[test]
fn a_build_covers_from_the_lowest_to_the_highest_level_its_entries_write() {
    assert_eq!(
        levels_of_build(json!({
            "passives": [{ "id": "melee17", "level_interval": [70, 80] }],
            "skills": [{ "id": "Spark", "level_interval": [65, 75], "support_skills": [
                { "id": "Pierce", "level_interval": [66, 70] }
            ] }],
            "inventory_slots": [{ "inventory_id": "Weapon1", "level_interval": [72, 90] }]
        })),
        (65, 90)
    );
    assert_eq!(
        levels_of_build(json!({ "passives": [{ "id": "melee17", "level_interval": [12, 30] }] })),
        (12, 30)
    );
    assert_eq!(
        levels_of_build(json!({ "skills": [{ "id": "Spark", "level_interval": 41 }] })),
        (41, 100)
    );
    assert_eq!(
        levels_of_build(json!({
            "inventory_slots": [{ "inventory_id": "Weapon1", "level_interval": [0, 7] }]
        })),
        (1, 7)
    );
}

#[test]
fn an_entry_without_an_interval_covers_every_level() {
    let every_level = (LOWEST_LEVEL, HIGHEST_LEVEL);
    let guide_of_the_maps = |entry: serde_json::Value| {
        levels_of_build(json!({
            "passives": [{ "id": "melee17", "level_interval": [65, 100] }, entry]
        }))
    };

    assert_eq!(guide_of_the_maps(json!("strength89")), every_level);
    assert_eq!(
        levels_of_build(json!({
            "passives": ["strength89"],
            "skills": [{ "id": "Spark", "support_skills": ["Pierce"] }],
            "inventory_slots": [{ "inventory_id": "Weapon1" }]
        })),
        every_level
    );
    assert_eq!(
        guide_of_the_maps(json!({ "id": "melee19", "level_interval": null })),
        every_level
    );
    assert_eq!(
        levels_of_build(json!({
            "passives": [{ "id": "melee17", "level_interval": [65, 100] }],
            "skills": [{ "id": "Spark" }]
        })),
        every_level
    );
    assert_eq!(
        levels_of_build(json!({
            "passives": [{ "id": "melee17", "level_interval": [65, 100] }],
            "inventory_slots": [{ "inventory_id": "Weapon1" }]
        })),
        every_level
    );
}

#[test]
fn an_entry_with_an_invalid_interval_covers_no_level() {
    assert_eq!(
        levels_of_build(json!({
            "passives": [
                { "id": "melee17", "level_interval": [65, 100] },
                { "id": "melee18", "level_interval": [30, 2] }
            ],
            "skills": [{ "id": "Spark", "level_interval": [] }],
            "inventory_slots": [{ "inventory_id": "Weapon1", "level_interval": 101 }]
        })),
        (65, 100)
    );
}

#[test]
fn a_support_covers_no_more_than_its_skill() {
    assert_eq!(
        levels_of_build(json!({
            "skills": [
                { "id": "Comet", "level_interval": [59, 80], "support_skills": [
                    { "id": "FromTheStart", "level_interval": [1, 100] },
                    { "id": "Never", "level_interval": [10, 20] }
                ] },
                { "id": "Invalid", "level_interval": [80, 59], "support_skills": [
                    { "id": "FromTheStart", "level_interval": [1, 100] }
                ] }
            ]
        })),
        (59, 80)
    );
    assert_eq!(
        levels_of_build(json!({
            "skills": [{ "id": "Spark", "level_interval": [30, 40], "support_skills": ["Pierce"] }]
        })),
        (30, 40)
    );
}

#[test]
fn a_build_without_a_valid_entry_covers_every_level() {
    let every_level = (LOWEST_LEVEL, HIGHEST_LEVEL);

    assert_eq!(levels_of_build(json!({})), every_level);
    assert_eq!(
        levels_of_build(json!({
            "passives": [{ "id": "melee17", "level_interval": [9, 3] }],
            "skills": [{ "id": "Spark", "level_interval": [], "support_skills": [
                { "id": "Pierce", "level_interval": [20, 30] }
            ] }],
            "inventory_slots": [{ "inventory_id": "Weapon1", "level_interval": 101 }]
        })),
        every_level
    );
}

#[test]
fn an_interval_is_shown_as_its_level_or_its_list_cut_after_three_numbers() {
    assert_eq!(LevelInterval::Level(40).shown(), ShownInterval::Level(40));
    for whole in [vec![], vec![1, 2], vec![1, 2, 3]] {
        assert_eq!(
            LevelInterval::Levels(whole.clone()).shown(),
            ShownInterval::Levels {
                first_numbers: &whole,
                is_cut: false
            },
            "{whole:?}"
        );
    }
    for long in [vec![1, 2, 3, 4], (1..=100_000).collect()] {
        assert_eq!(
            LevelInterval::Levels(long).shown(),
            ShownInterval::Levels {
                first_numbers: &[1, 2, 3],
                is_cut: true
            }
        );
    }
    // The first numbers as the file writes them, not the smallest.
    assert_eq!(
        LevelInterval::Levels(vec![90, 10, 50, 1]).shown(),
        ShownInterval::Levels {
            first_numbers: &[90, 10, 50],
            is_cut: true
        }
    );
}
