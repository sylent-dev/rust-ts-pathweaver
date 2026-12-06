use super::*;
use crate::fixtures::levels;

/// The entry of a thing over its levels, none for one that applies at no level.
fn setting(what: &'static str, levels: Option<LevelRange>) -> Setting<'static, &'static str> {
    Setting {
        what,
        levels,
        note: None,
    }
}

/// The hold of each thing at a level, by the entry that applies there.
fn holds_of_entries(
    entries: &[(&'static str, LevelRange)],
    level: u32,
) -> Vec<(&'static str, LevelRange)> {
    let holds = Holds::of(
        entries
            .iter()
            .map(|&(what, levels)| setting(what, Some(levels))),
    );
    entries
        .iter()
        .filter(|(_, levels)| levels.contains(level))
        .map(|&(what, levels)| (what, holds.at(level, &what, levels)))
        .collect()
}

#[test]
fn the_entries_of_a_thing_that_follow_one_another_are_one_hold() {
    let entries = [("Comet", levels(1, 5)), ("Comet", levels(6, 14))];

    assert_eq!(holds_of_entries(&entries, 3), [("Comet", levels(1, 14))]);
    assert_eq!(holds_of_entries(&entries, 10), [("Comet", levels(1, 14))]);
}

#[test]
fn the_entries_of_a_thing_one_level_apart_are_two_holds() {
    let entries = [("Comet", levels(1, 5)), ("Comet", levels(7, 14))];

    assert_eq!(holds_of_entries(&entries, 3), [("Comet", levels(1, 5))]);
    assert_eq!(holds_of_entries(&entries, 10), [("Comet", levels(7, 14))]);
}

#[test]
fn the_entries_of_a_thing_that_overlap_or_lie_inside_another_are_one_hold_whatever_their_order() {
    let inside = [("Comet", levels(20, 30)), ("Comet", levels(1, 50))];
    let overlapping = [("Comet", levels(30, 100)), ("Comet", levels(1, 50))];

    assert_eq!(
        holds_of_entries(&inside, 25),
        [("Comet", levels(1, 50)), ("Comet", levels(1, 50))]
    );
    assert_eq!(
        holds_of_entries(&overlapping, 40),
        [("Comet", levels(1, 100)), ("Comet", levels(1, 100))]
    );
}

#[test]
fn the_entries_of_two_things_are_held_apart() {
    let entries = [("Comet", levels(1, 5)), ("Spark", levels(6, 14))];

    assert_eq!(holds_of_entries(&entries, 3), [("Comet", levels(1, 5))]);
    assert_eq!(holds_of_entries(&entries, 10), [("Spark", levels(6, 14))]);
}

#[test]
fn an_entry_that_applies_at_no_level_holds_nothing() {
    let holds =
        Holds::of([setting("Comet", None), setting("Spark", Some(levels(1, 5)))].into_iter());

    assert_eq!(
        holds.at(3, &"Comet", levels(2, 4)),
        levels(2, 4),
        "a thing without a hold gets the levels of its entry"
    );
    assert_eq!(holds.at(3, &"Spark", levels(2, 4)), levels(1, 5));
}

#[test]
fn a_hold_says_since_and_until_inside_the_levels_of_a_character_and_neither_at_their_bounds() {
    assert_eq!(
        HeldLevels::of(levels(LOWEST_LEVEL, HIGHEST_LEVEL), Arrival::HeldBefore),
        HeldLevels {
            since: HeldSince::TheStart,
            until: None
        }
    );
    assert_eq!(
        HeldLevels::of(levels(2, 99), Arrival::HeldBefore),
        HeldLevels {
            since: HeldSince::Level(2),
            until: Some(99)
        }
    );
}

#[test]
fn a_hold_that_comes_at_the_level_says_so_whatever_its_first_level() {
    assert_eq!(
        HeldLevels::of(levels(LOWEST_LEVEL, 99), Arrival::ComesAtLevel),
        HeldLevels {
            since: HeldSince::ComesAtLevel,
            until: Some(99)
        }
    );
    assert_eq!(Arrival::of(true), Arrival::ComesAtLevel);
    assert_eq!(Arrival::of(false), Arrival::HeldBefore);
}

/// A build that takes these passives, written as in a file.
fn build_taking(passives: &serde_json::Value) -> Build {
    crate::fixtures::build(serde_json::json!({ "passives": passives }))
}

#[test]
fn a_passive_is_held_through_its_entries_that_follow_one_another_or_overlap_whatever_their_weapon_set()
 {
    let build = build_taking(&serde_json::json!([
        {"id": "bears1", "level_interval": [10, 30], "weapon_set": 1},
        {"id": "bears1", "level_interval": [31, 50], "weapon_set": 2},
        {"id": "bears1", "level_interval": [45, 60]},
        {"id": "bears1", "level_interval": [70, 80]},
        {"id": "bears2", "level_interval": [61, 69]}
    ]));

    assert_eq!(build.passive_hold_at("bears1", 40), Some(levels(10, 60)));
    assert_eq!(build.passive_hold_at("bears1", 75), Some(levels(70, 80)));
}

#[test]
fn a_passive_is_held_nowhere_it_is_not_taken_at_the_level() {
    let build = build_taking(&serde_json::json!([
        {"id": "bears1", "level_interval": [10, 30]},
        {"id": "bears2", "level_interval": [31, 50]}
    ]));

    assert_eq!(
        [9, 31, 40].map(|level| build.passive_hold_at("bears1", level)),
        [None, None, None]
    );
    assert_eq!(build.passive_hold_at("bears3", 20), None);
}
