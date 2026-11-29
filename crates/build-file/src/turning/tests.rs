use serde_json::json;

use super::*;
use crate::fixtures::{build, held, support};

/// What a build held before a level and holds at it, of what its turn reads there.
fn turn_of_the_levels_in_order_at(
    build: &Build,
    level: u32,
) -> (BuildAtLevel<'_>, BuildAtLevel<'_>) {
    let turn = build.turns().find(|turn| turn.level == level).unwrap();
    (turn.held_before, turn.held)
}

#[test]
fn a_turn_holds_only_the_things_that_turn_and_the_skills_of_their_supports() {
    let build = build(json!({
        "passives": ["strength89"],
        "skills": [
            { "id": "Spark", "support_skills": [{ "id": "Pierce", "level_interval": [3, 4] }] }
        ],
        "inventory_slots": [{ "inventory_id": "Weapon1", "unique_name": "Blackflame" }]
    }));
    let of_gems = |skills, supports| BuildAtLevel {
        skills,
        supports,
        passives: vec![],
        hints: vec![],
    };
    let nothing = || of_gems(vec![], vec![]);
    let spark_alone = || of_gems(vec![held("Spark")], vec![]);
    let spark_with_pierce = || of_gems(vec![held("Spark")], vec![held(support("Pierce", "Spark"))]);

    assert_eq!(
        turn_of_the_levels_in_order_at(&build, 2),
        (nothing(), nothing())
    );
    assert_eq!(
        turn_of_the_levels_in_order_at(&build, 3),
        (spark_alone(), spark_with_pierce())
    );
    assert_eq!(
        turn_of_the_levels_in_order_at(&build, 4),
        (nothing(), nothing())
    );
    assert_eq!(
        turn_of_the_levels_in_order_at(&build, 5),
        (spark_with_pierce(), spark_alone())
    );
}

#[test]
fn the_entries_of_a_thing_past_twenty_keep_the_order_of_the_file() {
    let notes: Vec<String> = (0..60).map(|number| format!("n{}", 59 - number)).collect();
    let entries = notes.iter().enumerate().map(|(number, note)| {
        json!({
            "id": if number % 2 == 0 { "Spark" } else { "Comet" },
            "level_interval": [2, 100],
            "additional_text": note,
        })
    });
    let skills: Vec<serde_json::Value> = entries.collect();
    let build = build(json!({ "passives": ["strength89"], "skills": skills }));
    let written_from = |first: usize| -> Vec<&str> {
        let of_the_skill = notes.iter().skip(first).step_by(2);
        of_the_skill.map(String::as_str).collect()
    };

    let (_, held) = turn_of_the_levels_in_order_at(&build, 2);

    // Two notes are compared as a set: their order is read from the notes themselves.
    let read = held.skills.iter().map(|skill| skill.notes.iter().collect());
    let read: Vec<Vec<&str>> = read.collect();
    assert_eq!(read, [written_from(0), written_from(1)]);
}
