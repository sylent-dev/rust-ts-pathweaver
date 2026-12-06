use serde_json::json;

use crate::fixtures::kept_json;
use crate::kept_tree::KeptTree;

#[test]
fn the_tree_of_a_build_at_a_level_crosses_whole_its_passives_by_their_places_among_those_drawn() {
    let tree = KeptTree::read(
        &json!({
            "passives": {
                "start": {"x": 0, "y": 0, "kind": "classStart"},
                "bears1": {"x": 0, "y": 1, "kind": "small"},
                "bears2": {"x": 0, "y": 2, "kind": "small"},
                "bears3": {"x": 0, "y": 3, "kind": "small"},
                "AscendancyDruid1Small1": {
                    "x": 0, "y": 4, "kind": "small", "ascendancy": "Druid1"
                }
            },
            "links": [
                {"from": "start", "to": "bears1"},
                {"from": "bears1", "to": "bears2"},
                {"from": "bears2", "to": "bears3"},
                {"from": "start", "to": "AscendancyDruid1Small1"}
            ],
            "classes": {"Druid": {"start": "start", "ascendancies": {"Druid1": {}}}}
        })
        .to_string(),
    )
    .unwrap();
    let build = kept_json(&json!({
        "name": "An Oracle",
        "ascendancy": "Druid1",
        "passives": [
            "start",
            "AscendancyDruid1Small1",
            {"id": "bears1", "level_interval": [1, 100]},
            {"id": "bears2", "level_interval": [10, 100], "weapon_set": 1},
            {"id": "bears3", "level_interval": [20, 100], "weapon_set": 2}
        ]
    }));

    // Drawn: the passive of the Oracle, then `bears1` to `bears3`, then the start.
    assert_eq!(
        serde_json::to_value(build.shown_tree_at(&tree, 10)).unwrap(),
        json!({
            "passives": [
                {"drawnPlace": 0, "state": "taken", "weaponSets": "bothSets"},
                {"drawnPlace": 1, "state": "taken", "weaponSets": "bothSets"},
                {"drawnPlace": 2, "state": "newlyTaken", "weaponSets": "firstSetAlone"},
                {"drawnPlace": 3, "state": "takenLater", "weaponSets": "secondSetAlone"},
                {"drawnPlace": 4, "state": "taken", "weaponSets": "bothSets"}
            ],
            "pointsSpent": {
                "shared": 1,
                "firstSet": 1,
                "secondSet": 0,
                "ascendancy": 1,
                "ascendancyPoints": 8
            }
        })
    );
}
