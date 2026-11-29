use serde_json::json;

use super::*;
use crate::fixtures::build;

/// The levels from `first` to `last`, both included.
fn levels(first: u32, last: u32) -> LevelRange {
    LevelRange::between(first, last).unwrap()
}

/// A row of a skill without a note, not new.
fn skill_row(
    id: &'static str,
    levels: LevelRange,
    supports: Vec<SupportRow<'static>>,
) -> SkillRow<'static> {
    SkillRow {
        id,
        levels,
        note: None,
        is_new: false,
        supports,
    }
}

/// A row of a support without a note, not new.
fn support_row(id: &'static str, levels: LevelRange) -> SupportRow<'static> {
    SupportRow {
        id,
        levels,
        note: None,
        is_new: false,
    }
}

/// The ids of the new gems of the rows at a level: each skill, then its supports.
fn new_gems_at(build: &Build, level: u32) -> Vec<&str> {
    let rows = build.skill_rows_at(level);
    let gems = rows.iter().flat_map(|skill| {
        let supports = skill.supports.iter().filter(|support| support.is_new);
        let supports = supports.map(|support| support.id);
        skill.is_new.then_some(skill.id).into_iter().chain(supports)
    });
    gems.collect()
}

#[test]
fn the_rows_are_the_entries_that_apply_at_the_level_in_the_order_of_the_file() {
    let build = build(json!({
        "skills": [
            { "id": "Earthquake", "level_interval": [1, 5] },
            { "id": "Comet", "level_interval": [59, 80], "support_skills": [
                { "id": "FromTheStart", "level_interval": [1, 100] },
                { "id": "Late", "level_interval": [70, 100] },
                "Always"
            ] },
            { "id": "Earthquake", "level_interval": [6, 14], "support_skills": ["Aftershock"] },
            "Boneshatter"
        ]
    }));

    // Past the level each row starts at: the tests below say what is new.
    assert_eq!(
        build.skill_rows_at(5),
        [
            skill_row("Earthquake", levels(1, 5), vec![]),
            skill_row("Boneshatter", levels(1, 100), vec![]),
        ]
    );
    assert_eq!(
        build.skill_rows_at(7),
        [
            skill_row(
                "Earthquake",
                levels(6, 14),
                vec![support_row("Aftershock", levels(6, 14))]
            ),
            skill_row("Boneshatter", levels(1, 100), vec![]),
        ]
    );
    let comet = |supports| skill_row("Comet", levels(59, 80), supports);
    assert_eq!(
        build.skill_rows_at(60).first(),
        Some(&comet(vec![
            support_row("FromTheStart", levels(59, 80)),
            support_row("Always", levels(59, 80)),
        ]))
    );
    assert_eq!(
        build.skill_rows_at(71).first(),
        Some(&comet(vec![
            support_row("FromTheStart", levels(59, 80)),
            support_row("Late", levels(70, 80)),
            support_row("Always", levels(59, 80)),
        ]))
    );
}

#[test]
fn an_entry_that_applies_at_no_level_has_no_row() {
    let long_id = "Skill".repeat(50);
    let build = build(json!({
        "skills": [
            { "id": "Invalid", "level_interval": [20, 10] },
            { "id": long_id },
            { "id": "Comet", "level_interval": [59, 80], "support_skills": [
                { "id": "Outside", "level_interval": [1, 10] },
                { "id": "AlsoInvalid", "level_interval": [1, 2, 3] },
                { "id": "Support".repeat(50) },
                "Always"
            ] }
        ]
    }));

    assert_eq!(
        build.skill_rows_at(60),
        [skill_row(
            "Comet",
            levels(59, 80),
            vec![support_row("Always", levels(59, 80))]
        )]
    );
}

#[test]
fn a_level_a_character_doesnt_have_has_no_row() {
    let build = build(json!({ "skills": ["Boneshatter"] }));

    assert_eq!(build.skill_rows_at(0), []);
    assert_eq!(build.skill_rows_at(101), []);
}

#[test]
fn a_note_is_the_text_of_its_author_without_the_spaces_around_it() {
    let build = build(json!({
        "skills": [
            { "id": "Earthquake", "additional_text": "  Level it first. \n", "support_skills": [
                { "id": "Aftershock", "additional_text": " \n\t " },
                { "id": "Fist", "additional_text": "Swap at 30." }
            ] }
        ]
    }));

    let rows = build.skill_rows_at(1);
    let notes: Vec<_> = rows
        .iter()
        .flat_map(|skill| {
            [skill.note]
                .into_iter()
                .chain(skill.supports.iter().map(|support| support.note))
        })
        .collect();
    assert_eq!(notes, [Some("Level it first."), None, Some("Swap at 30.")]);
}

#[test]
fn a_skill_is_new_where_it_comes_and_its_supports_come_with_it() {
    let build = build(json!({
        "skills": [
            { "id": "Earthquake", "level_interval": [1, 50] },
            { "id": "Comet", "level_interval": [10, 100], "support_skills": [
                { "id": "FromTheStart", "level_interval": [1, 100] },
                { "id": "Late", "level_interval": [20, 100] }
            ] }
        ]
    }));

    assert_eq!(
        new_gems_at(&build, 1),
        [] as [&str; 0],
        "the lowest level covered"
    );
    assert_eq!(new_gems_at(&build, 10), ["Comet"]);
    assert_eq!(new_gems_at(&build, 11), [] as [&str; 0]);
    assert_eq!(new_gems_at(&build, 20), ["Late"]);
}

#[test]
fn a_skill_set_again_by_another_entry_isnt_new_but_the_supports_it_brings_are() {
    let build = build(json!({
        "skills": [
            { "id": "Earthquake", "level_interval": [1, 5], "support_skills": ["Aftershock"] },
            { "id": "Earthquake", "level_interval": [6, 14], "support_skills": ["Aftershock", "Fist"] }
        ]
    }));

    assert_eq!(new_gems_at(&build, 6), ["Fist"]);
}

#[test]
fn a_support_is_new_on_the_skill_it_comes_onto_only() {
    let build = build(json!({
        "skills": [
            { "id": "Earthquake", "support_skills": [{ "id": "Fist", "level_interval": [30, 100] }] },
            { "id": "Boneshatter", "support_skills": ["Fist"] }
        ]
    }));

    let rows = build.skill_rows_at(30);
    let fists: Vec<_> = rows
        .iter()
        .flat_map(|skill| {
            skill
                .supports
                .iter()
                .map(move |support| (skill.id, support.id, support.is_new))
        })
        .collect();
    assert_eq!(
        fists,
        [("Earthquake", "Fist", true), ("Boneshatter", "Fist", false)]
    );
}

#[test]
fn nothing_is_new_at_the_lowest_level_of_a_build_that_starts_past_1() {
    let build = build(json!({
        "passives": [{ "id": "p", "level_interval": [65, 100] }],
        "skills": [
            { "id": "Comet", "level_interval": [65, 100], "support_skills": ["Fist"] },
            { "id": "Spark", "level_interval": [66, 100] }
        ]
    }));

    assert_eq!(new_gems_at(&build, 65), [] as [&str; 0]);
    assert_eq!(new_gems_at(&build, 66), ["Spark"]);
}
