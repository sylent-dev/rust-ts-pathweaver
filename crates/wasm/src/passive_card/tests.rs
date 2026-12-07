use serde_json::{Value, json};

use crate::fixtures::{druid_tree, kept_json, plain_note};

#[test]
fn the_card_of_a_passive_crosses_its_state_its_level_and_the_notes_of_its_author() {
    let tree = druid_tree(
        &json!({
            "start": {"x": 0, "y": 0, "kind": "classStart"},
            "bears1": {"x": 0, "y": 1, "kind": "small"},
            "bears2": {"x": 0, "y": 2, "kind": "small"}
        }),
        &json!([{"from": "start", "to": "bears1"}, {"from": "bears1", "to": "bears2"}]),
    );
    let build = kept_json(&json!({
        "name": "An Oracle",
        "ascendancy": "Druid1",
        "passives": [
            {"id": "bears1", "level_interval": [10, 100], "additional_text": "early"},
            {"id": "bears2", "level_interval": [20, 30]}
        ]
    }));
    let card = |drawn_place: usize, level: u32| -> Value {
        serde_json::to_value(build.shown_passive_on_its_card(&tree, drawn_place, level)).unwrap()
    };
    let notes = |texts: &[&str]| {
        let notes: Vec<Value> = texts.iter().map(|&text| plain_note(text)).collect();
        json!({ "notes": notes, "more": 0 })
    };

    // Drawn: `bears1`, `bears2`, then the start, by their ids.
    assert_eq!(
        [
            card(0, 50),
            card(1, 10),
            card(1, 31),
            card(2, 50),
            card(3, 50)
        ],
        [
            json!({"kind": "takenSince", "level": 10, "authorNotes": notes(&["early"])}),
            json!({"kind": "takenLater", "level": 20, "authorNotes": notes(&[])}),
            json!({"kind": "notTaken"}),
            json!({"kind": "notTaken"}),
            json!({"kind": "notTaken"}),
        ]
    );
}
