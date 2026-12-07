use std::f64::consts::FRAC_PI_2;

use serde_json::{Value, json};

use super::{PassiveKind, PassiveOffer};
use crate::fixtures::kept_json;
use crate::kept_tree::KeptTree;

/// The tree of the passives and the links given, with the Druid, its Oracle (`Druid1`) and a
/// notable it has in place of `below`.
fn druid_tree_with_a_replacement(passives: &Value, links: &Value) -> KeptTree {
    let replacements = json!({"below": {"id": "druid_below", "kind": "notable", "iconIndex": 9}});
    let druid =
        json!({"start": "start", "ascendancies": {"Druid1": {}}, "replacements": replacements});
    let tree = json!({"passives": passives, "links": links, "classes": {"Druid": druid}});
    KeptTree::read(&tree.to_string()).unwrap()
}

/// A passive the game offers to every build, as it crosses: by these texts, at this position,
/// of this kind, with the icon of this index.
fn passive_json(texts_id: &str, (x, y): (f64, f64), kind: &str, icon_index: Option<u32>) -> Value {
    json!({
        "x": x,
        "y": y,
        "kind": kind,
        "iconIndex": icon_index,
        "textsId": texts_id,
        "offer": "everyBuild"
    })
}

#[test]
fn what_a_tree_draws_crosses_whole_its_links_by_the_places_of_their_passives() {
    let tree = druid_tree_with_a_replacement(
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
        serde_json::to_value(tree.shown_tree_without_a_build()).unwrap(),
        json!({
            "passives": [
                passive_json("above", (0.5, -10.0), "jewelSocket", None),
                passive_json("below", (0.5, 10.0), "small", Some(7)),
                passive_json("right", (10.5, 0.0), "notable", Some(8)),
                passive_json("start", (0.0, 0.0), "classStart", None)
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
    use pathweaver_passive_tree::PassiveKind as CorePassiveKind;

    let names = [
        CorePassiveKind::Small,
        CorePassiveKind::Attribute,
        CorePassiveKind::Notable,
        CorePassiveKind::Keystone,
        CorePassiveKind::JewelSocket,
        CorePassiveKind::ClassStart,
        CorePassiveKind::AscendancyStart,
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
fn each_offer_of_a_passive_crosses_by_its_name_without_its_ascendancy() {
    use pathweaver_passive_tree::PassiveOffer as CorePassiveOffer;

    let names = [
        CorePassiveOffer::EveryBuild,
        CorePassiveOffer::ItsAscendancy("Druid1"),
        CorePassiveOffer::OneAscendancyAlone("Druid1"),
    ]
    .map(|offer| serde_json::to_value(PassiveOffer::from(offer)).unwrap());
    assert_eq!(names, ["everyBuild", "itsAscendancy", "oneAscendancyAlone"]);
}

#[test]
fn what_a_tree_draws_for_a_build_crosses_each_passive_as_the_build_has_it() {
    let tree = druid_tree_with_a_replacement(
        &json!({
            "start": {"x": 0, "y": 0, "kind": "classStart"},
            "below": {"x": 0, "y": 10, "kind": "small", "iconIndex": 7},
            "oracle1": {
                "x": 10, "y": 10, "kind": "small", "iconIndex": 8,
                "unlockedBy": {"ascendancy": "Druid1", "passives": []}
            },
            "AscendancyDruid1Start": {
                "x": 0, "y": 1, "kind": "ascendancyStart", "ascendancy": "Druid1"
            },
            "anoint1": {"x": 20, "y": 0, "kind": "notable", "iconIndex": 5},
            "anoint2": {"x": 30, "y": 0, "kind": "notable", "iconIndex": 6}
        }),
        &json!([
            {"from": "start", "to": "below"},
            {"from": "below", "to": "oracle1"},
            {"from": "start", "to": "AscendancyDruid1Start"}
        ]),
    );
    let build = kept_json(&json!({
        "name": "An Oracle",
        "ascendancy": "Druid1",
        "passives": [
            "below",
            {"id": "anoint1", "level_interval": [20, 100], "weapon_set": 1},
            {"id": "anoint2", "level_interval": [50, 10]}
        ]
    }));

    // The passives of the Oracle with those of every build, the passive the Druid has
    // another in place of as that other, and of the two without a link the one the build
    // takes at a level; no link to the start of the ascendancy.
    assert_eq!(
        serde_json::to_value(build.shown_tree(&tree)).unwrap(),
        json!({
            "passives": [
                {
                    "x": 0.0, "y": 1.0, "kind": "ascendancyStart", "iconIndex": null,
                    "textsId": "AscendancyDruid1Start", "offer": "itsAscendancy"
                },
                passive_json("anoint1", (20.0, 0.0), "notable", Some(5)),
                passive_json("druid_below", (0.0, 10.0), "notable", Some(9)),
                {
                    "x": 10.0, "y": 10.0, "kind": "small", "iconIndex": 8,
                    "textsId": "oracle1", "offer": "oneAscendancyAlone"
                },
                passive_json("start", (0.0, 0.0), "classStart", None)
            ],
            "links": [
                {"from": 4, "to": 2, "arc": null},
                {"from": 2, "to": 3, "arc": null}
            ]
        })
    );
    // Without a build, the passives of every build as the tree has them.
    assert_eq!(
        serde_json::to_value(tree.shown_tree_without_a_build()).unwrap()["passives"],
        json!([
            passive_json("below", (0.0, 10.0), "small", Some(7)),
            passive_json("start", (0.0, 0.0), "classStart", None)
        ])
    );
}
