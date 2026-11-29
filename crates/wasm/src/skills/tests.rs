use serde_json::json;

use crate::kept_build::KeptBuild;
use crate::read::read_file;

/// The build of a text, kept as the page keeps it.
fn kept(text: &str) -> KeptBuild {
    read_file(text.as_bytes()).unwrap()
}

#[test]
fn the_skills_of_a_level_cross_with_their_supports_their_holds_their_notes_read_and_what_is_new() {
    let plain = json!({ "isBold": false, "isItalic": false, "isUnderlined": false, "size": null, "colour": null });
    let gold = json!({ "isBold": false, "isItalic": false, "isUnderlined": false, "size": null,
        "colour": { "kind": "named", "name": "gold" } });
    let build = kept(
        &json!({
            "name": "Comet at 59",
            "skills": [
                { "id": "Earthquake", "level_interval": [1, 58] },
                { "id": "Comet", "level_interval": [59, 80], "additional_text": " <gold>{Main} skill ", "support_skills": [
                    { "id": "FromTheStart", "level_interval": [1, 100], "additional_text": "Keep it" },
                    { "id": "Late", "level_interval": [70, 100] }
                ] }
            ]
        })
        .to_string(),
    );

    assert_eq!(
        serde_json::to_value(build.shown_skills(59)).unwrap(),
        json!({ "skills": [{
            "id": "Comet",
            "held": { "since": { "kind": "comesAtLevel" }, "until": 80 },
            "note": { "pieces": [
                { "kind": "text", "text": "Main", "style": gold },
                { "kind": "text", "text": " skill", "style": plain }
            ], "isCut": false },
            "isNew": true,
            "supports": [{
                "id": "FromTheStart",
                "held": { "since": { "kind": "comesAtLevel" }, "until": 80 },
                "note": { "pieces": [{ "kind": "text", "text": "Keep it", "style": plain }], "isCut": false },
                "isNew": false
            }]
        }] })
    );
    assert_eq!(
        serde_json::to_value(build.shown_skills(70)).unwrap()["skills"][0]["supports"][1],
        json!({
            "id": "Late",
            "held": { "since": { "kind": "comesAtLevel" }, "until": 80 },
            "note": null,
            "isNew": true
        })
    );
    assert_eq!(
        serde_json::to_value(build.shown_skills(60)).unwrap()["skills"][0]["held"],
        json!({ "since": { "kind": "level", "level": 59 }, "until": 80 })
    );
    assert_eq!(
        serde_json::to_value(build.shown_skills(30)).unwrap()["skills"][0]["held"],
        json!({ "since": { "kind": "theStart" }, "until": 58 })
    );
    assert_eq!(build.shown_skills(101).skills, []);
}
