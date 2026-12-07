use serde_json::json;

use crate::fixtures::kept_json;
use crate::kept_tree::KeptTree;

#[test]
fn the_passives_the_tree_doesnt_draw_cross_with_their_levels_and_why() {
    let tree = KeptTree::read(
        &json!({
            "passives": {
                "start": {"x": 0, "y": 0, "kind": "classStart"},
                "bears1": {"x": 0, "y": 1, "kind": "small"},
                "AscendancyDruid2Small1": {
                    "x": 0, "y": 4, "kind": "small", "ascendancy": "Druid2"
                }
            },
            "links": [{"from": "start", "to": "bears1"}],
            "classes": {"Druid": {"start": "start", "ascendancies": {"Druid1": {}, "Druid2": {}}}}
        })
        .to_string(),
    )
    .unwrap();
    let build = kept_json(&json!({
        "name": "An Oracle",
        "ascendancy": "Druid1",
        "passives": [
            "start",
            "bears1",
            {"id": "not_a_real_passive_123", "level_interval": [41, 100]},
            "AscendancyDruid2Small1"
        ]
    }));

    assert_eq!(
        serde_json::to_value(build.shown_passives_not_drawn(&tree)).unwrap(),
        json!({
            "passives": [
                {
                    "id": "not_a_real_passive_123",
                    "ownLevels": {"first": 41, "last": 100},
                    "reason": {"kind": "unknown"}
                },
                {
                    "id": "AscendancyDruid2Small1",
                    "ownLevels": {"first": 1, "last": 100},
                    "reason": {"kind": "ofAnotherAscendancy", "ascendancy": "Druid2"}
                }
            ]
        })
    );
}
