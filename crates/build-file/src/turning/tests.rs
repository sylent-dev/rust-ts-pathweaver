use serde_json::json;

use super::*;
use crate::fixtures::{build, held, support};

/// What a build held before a level and holds at it, of what its turn reads there.
fn turn_at(build: &Build, level: u32) -> (BuildAtLevel<'_>, BuildAtLevel<'_>) {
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

    assert_eq!(turn_at(&build, 2), (nothing(), nothing()));
    assert_eq!(turn_at(&build, 3), (spark_alone(), spark_with_pierce()));
    assert_eq!(turn_at(&build, 4), (nothing(), nothing()));
    assert_eq!(turn_at(&build, 5), (spark_with_pierce(), spark_alone()));
}
