use std::f64::consts::FRAC_PI_2;

use pathweaver_passive_tree::{TreeError, TreePart};
use serde_json::{Value, json};

use super::{PassiveKind, drawn_tree};

/// The text of a `tree.json` of the passives and the links given, with the Monk.
fn tree_json(passives: &Value, links: &Value) -> String {
    let classes = json!({"Monk": {"start": "start", "ascendancies": {}}});
    json!({"passives": passives, "links": links, "classes": classes}).to_string()
}

#[test]
fn what_a_tree_draws_crosses_whole_its_links_by_the_places_of_their_passives() {
    let text = tree_json(
        &json!({
            "start": {"x": 0, "y": 0, "kind": "classStart"},
            "right": {"x": 10.5, "y": 0, "kind": "notable", "iconIndex": 8},
            "below": {"x": 0.5, "y": 10, "kind": "small", "iconIndex": 7},
            "above": {"x": 0.5, "y": -10, "kind": "jewelSocket"}
        }),
        &json!([
            {"from": "start", "to": "right"},
            {"from": "right", "to": "below", "curveCentre": {"x": 0.5, "y": 0}},
            {
                "from": "above",
                "to": "below",
                "curveCentre": {"x": 0.5, "y": 0},
                "halfTurn": "anticlockwise"
            }
        ]),
    );

    assert_eq!(
        serde_json::to_value(drawn_tree(&text).unwrap()).unwrap(),
        json!({
            "passives": [
                {"x": 0.5, "y": -10.0, "kind": "jewelSocket", "iconIndex": null},
                {"x": 0.5, "y": 10.0, "kind": "small", "iconIndex": 7},
                {"x": 10.5, "y": 0.0, "kind": "notable", "iconIndex": 8},
                {"x": 0.0, "y": 0.0, "kind": "classStart", "iconIndex": null}
            ],
            "links": [
                {"from": 3, "to": 2, "arc": null},
                {"from": 2, "to": 1, "arc": {
                    "centreX": 0.5,
                    "centreY": 0.0,
                    "radius": 10.0,
                    "startAngle": 0.0,
                    "endAngle": FRAC_PI_2,
                    "turnsAnticlockwise": false
                }},
                {"from": 0, "to": 1, "arc": {
                    "centreX": 0.5,
                    "centreY": 0.0,
                    "radius": 10.0,
                    "startAngle": -FRAC_PI_2,
                    "endAngle": FRAC_PI_2,
                    "turnsAnticlockwise": true
                }}
            ]
        })
    );
}

#[test]
fn each_kind_of_passive_crosses_by_the_name_tree_json_gives_it() {
    use pathweaver_passive_tree::PassiveKind as Kind;

    let names = [
        Kind::Small,
        Kind::Attribute,
        Kind::Notable,
        Kind::Keystone,
        Kind::JewelSocket,
        Kind::ClassStart,
        Kind::AscendancyStart,
    ]
    .map(|kind| serde_json::to_value(PassiveKind::from(kind)).unwrap());
    assert_eq!(
        names,
        [
            "small",
            "attribute",
            "notable",
            "keystone",
            "jewelSocket",
            "classStart",
            "ascendancyStart"
        ]
    );
}

#[test]
fn a_text_that_is_not_a_tree_gives_the_error_of_the_core() {
    assert!(matches!(
        drawn_tree("not a tree"),
        Err(TreeError::NotATree { .. })
    ));
    let link_to_nothing = tree_json(
        &json!({"start": {"x": 0, "y": 0, "kind": "classStart"}}),
        &json!([{"from": "start", "to": "gone"}]),
    );
    assert_eq!(
        drawn_tree(&link_to_nothing),
        Err(TreeError::UnknownPassive {
            id: "gone".to_owned(),
            named_by: TreePart::Link {
                from: "start".to_owned(),
                to: "gone".to_owned()
            }
        })
    );
}
