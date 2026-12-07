use std::collections::BTreeMap;

use serde_json::json;

use crate::fixtures::{read_witch_tree_with, witch_tree};
use crate::{
    LinkCurve, PassiveCondition, PassiveKind, PassiveTree, ReplaceableKind, ReplacementPassive,
    TreeAscendancy, TreeClass, TreeError, TreeLink, TreePart, TreePassive, TreePosition, TurnWay,
};

/// A passive of every class, at `(x, y)`, with nothing the format lets a passive go without.
fn bare_passive(id: &str, (x, y): (f64, f64), kind: PassiveKind) -> TreePassive {
    TreePassive {
        id: id.to_owned(),
        position: TreePosition { x, y },
        kind,
        icon_index: None,
        ascendancy: None,
        unlocked_by: None,
        hides_its_links: false,
        costs_no_point: false,
    }
}

/// The one passive a class or an ascendancy has in place of `replaced`.
fn one_replacement(
    replaced: &str,
    replacement: ReplacementPassive,
) -> BTreeMap<String, ReplacementPassive> {
    BTreeMap::from([(replaced.to_owned(), replacement)])
}

#[test]
fn a_tree_is_read_with_every_field_of_its_format() {
    let tree = PassiveTree::read(&witch_tree().to_string()).unwrap();

    assert_eq!(
        tree.passives(),
        [
            TreePassive {
                ascendancy: Some("Witch1".to_owned()),
                ..bare_passive(
                    "AscendancyWitch1Start",
                    (0.0, 0.0),
                    PassiveKind::AscendancyStart
                )
            },
            TreePassive {
                icon_index: Some(7),
                ..bare_passive("spells1", (12.5, -1600.0), PassiveKind::Small)
            },
            TreePassive {
                icon_index: Some(8),
                unlocked_by: Some(PassiveCondition {
                    ascendancy: Some("Witch1".to_owned()),
                    passives: vec!["spells1".to_owned()],
                }),
                hides_its_links: true,
                costs_no_point: true,
                ..bare_passive("spells2", (80.0, -1700.0), PassiveKind::Notable)
            },
            bare_passive("witch_start", (0.0, -1442.83), PassiveKind::ClassStart),
        ]
    );
    assert_eq!(
        tree.links(),
        [
            TreeLink {
                from: "witch_start".to_owned(),
                to: "spells1".to_owned(),
                curve: None,
            },
            TreeLink {
                from: "spells2".to_owned(),
                to: "spells1".to_owned(),
                curve: Some(LinkCurve {
                    centre: TreePosition {
                        x: 46.25,
                        y: -1650.0
                    },
                    half_turn: Some(TurnWay::Anticlockwise),
                }),
            },
        ]
    );
    let lich_of_the_tests = TreeAscendancy {
        passives_of: Some("Witch1".to_owned()),
        replacements: one_replacement(
            "AscendancyWitch1Start",
            ReplacementPassive {
                id: "AscendancyAltWitch1Start".to_owned(),
                kind: ReplaceableKind::Small,
                icon_index: 9,
            },
        ),
    };
    let ascendancy_with_its_own_passives = TreeAscendancy {
        passives_of: None,
        replacements: BTreeMap::new(),
    };
    assert_eq!(
        tree.classes(),
        &BTreeMap::from([(
            "Witch".to_owned(),
            TreeClass {
                start: "witch_start".to_owned(),
                ascendancies: BTreeMap::from([
                    ("Witch1".to_owned(), ascendancy_with_its_own_passives),
                    ("Witch1b".to_owned(), lich_of_the_tests),
                ]),
                replacements: one_replacement(
                    "spells1",
                    ReplacementPassive {
                        id: "witch_spells1".to_owned(),
                        kind: ReplaceableKind::Notable,
                        icon_index: 10,
                    },
                ),
            }
        )])
    );
}

#[test]
fn a_passive_a_condition_a_curve_and_a_class_go_without_the_fields_the_format_lets_absent() {
    let tree = PassiveTree::read(
        &json!({
            "passives": {
                "start": {"x": 1, "y": 2, "kind": "classStart"},
                "taken_after_the_start": {
                    "x": 3,
                    "y": 4,
                    "kind": "small",
                    "unlockedBy": {"passives": ["start"]}
                }
            },
            "links": [{
                "from": "start",
                "to": "taken_after_the_start",
                "curveCentre": {"x": 3, "y": 2}
            }],
            "classes": {"Monk": {"start": "start", "ascendancies": {}}}
        })
        .to_string(),
    )
    .unwrap();

    assert_eq!(
        tree.passives(),
        [
            bare_passive("start", (1.0, 2.0), PassiveKind::ClassStart),
            TreePassive {
                unlocked_by: Some(PassiveCondition {
                    ascendancy: None,
                    passives: vec!["start".to_owned()],
                }),
                ..bare_passive("taken_after_the_start", (3.0, 4.0), PassiveKind::Small)
            },
        ]
    );
    assert_eq!(
        tree.links(),
        [TreeLink {
            from: "start".to_owned(),
            to: "taken_after_the_start".to_owned(),
            curve: Some(LinkCurve {
                centre: TreePosition { x: 3.0, y: 2.0 },
                half_turn: None,
            }),
        }]
    );
    assert_eq!(
        tree.classes(),
        &BTreeMap::from([(
            "Monk".to_owned(),
            TreeClass {
                start: "start".to_owned(),
                ascendancies: BTreeMap::new(),
                replacements: BTreeMap::new(),
            }
        )])
    );
}

#[test]
fn the_passives_are_sorted_by_id_whatever_the_order_of_their_file() {
    let passive = json!({"x": 0, "y": 0, "kind": "small"});
    let tree = PassiveTree::read(
        &json!({
            "passives": {
                "spells2": passive,
                "spells10": passive,
                "Spells3": passive,
                "spells1": passive,
            },
            "links": [],
            "classes": {}
        })
        .to_string(),
    )
    .unwrap();

    let ids: Vec<&str> = tree
        .passives()
        .iter()
        .map(|passive| passive.id.as_str())
        .collect();
    // By their bytes, as `str` compares: a capital before the small letters, `1` before `10`
    // before `2`.
    assert_eq!(ids, ["Spells3", "spells1", "spells10", "spells2"]);
}

#[test]
fn each_kind_of_passive_is_read_by_the_name_the_format_gives_it() {
    let kinds = [
        ("small", PassiveKind::Small),
        ("attribute", PassiveKind::Attribute),
        ("notable", PassiveKind::Notable),
        ("keystone", PassiveKind::Keystone),
        ("jewelSocket", PassiveKind::JewelSocket),
        ("classStart", PassiveKind::ClassStart),
        ("ascendancyStart", PassiveKind::AscendancyStart),
    ];
    for (name, kind) in kinds {
        let tree = read_witch_tree_with("/passives/spells1/kind", json!(name)).unwrap();
        let read_kinds: Vec<PassiveKind> = tree
            .passives()
            .iter()
            .filter(|passive| passive.id == "spells1")
            .map(|passive| passive.kind)
            .collect();
        assert_eq!(read_kinds, [kind], "{name}");
    }
}

#[test]
fn the_kind_of_a_replacement_is_that_kind_of_passive() {
    assert_eq!(
        [ReplaceableKind::Small, ReplaceableKind::Notable].map(PassiveKind::from),
        [PassiveKind::Small, PassiveKind::Notable]
    );
}

/// Whether reading the text fails as a text that isn't in the format of `tree.json`.
#[test]
fn every_kind_of_passive_costs_a_point_but_the_starts_and_those_free_or_an_option() {
    let kinds = [
        PassiveKind::Small,
        PassiveKind::Attribute,
        PassiveKind::Notable,
        PassiveKind::Keystone,
        PassiveKind::JewelSocket,
        PassiveKind::ClassStart,
        PassiveKind::AscendancyStart,
    ];
    let costs = |costs_no_point: bool| -> Vec<(PassiveKind, bool)> {
        let passives = kinds.map(|kind| TreePassive {
            costs_no_point,
            ..bare_passive("a passive", (0.0, 0.0), kind)
        });
        passives
            .iter()
            .map(|passive| (passive.kind, passive.costs_a_point()))
            .collect()
    };

    assert_eq!(
        costs(false),
        [
            (PassiveKind::Small, true),
            (PassiveKind::Attribute, true),
            (PassiveKind::Notable, true),
            (PassiveKind::Keystone, true),
            (PassiveKind::JewelSocket, true),
            (PassiveKind::ClassStart, false),
            (PassiveKind::AscendancyStart, false),
        ]
    );
    assert_eq!(
        costs(true),
        kinds.map(|kind| (kind, false)).to_vec(),
        "free, or an option of a choice"
    );
}

fn is_not_a_tree(text: &str) -> bool {
    matches!(PassiveTree::read(text), Err(TreeError::NotATree { .. }))
}

#[test]
fn a_text_that_is_not_json_is_not_a_tree() {
    assert!(is_not_a_tree(""));
    assert!(is_not_a_tree("{\"passives\":"));
    assert!(is_not_a_tree("a tree"));
}

#[test]
fn json_of_another_shape_is_not_a_tree() {
    assert!(is_not_a_tree("[]"));
    assert!(is_not_a_tree("{}"));
    // Each of the three parts is needed, even empty.
    assert!(is_not_a_tree(r#"{"passives":{},"links":[]}"#));
    assert!(is_not_a_tree(r#"{"passives":{},"classes":{}}"#));
    assert!(is_not_a_tree(r#"{"links":[],"classes":{}}"#));
    assert!(PassiveTree::read(r#"{"passives":{},"links":[],"classes":{}}"#).is_ok());
}

#[test]
fn a_value_the_format_does_not_allow_is_not_a_tree() {
    let wrong_values = [
        ("/passives/spells1/kind", json!("mastery")),
        ("/passives/spells1/kind", json!("jewel_socket")),
        ("/passives/spells1/x", json!("12.5")),
        ("/passives/spells1/iconIndex", json!(-1)),
        ("/passives/spells1/iconIndex", json!(7.5)),
        ("/passives/spells2/hidesItsLinks", json!("yes")),
        ("/passives/spells2/unlockedBy", json!(["spells1"])),
        ("/links/0", json!(["witch_start", "spells1"])),
        ("/links/1/curveCentre", json!({"x": 40})),
        ("/links/1/halfTurn", json!("counterclockwise")),
        ("/links/1/halfTurn", json!(true)),
        ("/classes/Witch/start", json!(null)),
        (
            "/classes/Witch/replacements/spells1",
            json!("witch_spells1"),
        ),
        // A replacement is a small passive or a notable, never of the other kinds of a passive.
        (
            "/classes/Witch/replacements/spells1/kind",
            json!("keystone"),
        ),
    ];
    for (pointer, wrong_value) in wrong_values {
        assert!(
            matches!(
                read_witch_tree_with(pointer, wrong_value),
                Err(TreeError::NotATree { .. })
            ),
            "{pointer}"
        );
    }
}

#[test]
fn the_half_turn_of_a_link_without_a_curve_is_not_a_tree() {
    let text = "{\n\"passives\":{\n\"a\":{\"x\":0,\"y\":0,\"kind\":\"small\"},\n\"b\":{\"x\":9,\"y\":0,\"kind\":\"small\"}\n},\n\"links\":[\n{\"from\":\"a\",\"to\":\"b\",\"halfTurn\":\"clockwise\"}\n],\n\"classes\":{}\n}";

    assert_eq!(
        PassiveTree::read(text),
        Err(TreeError::NotATree {
            // The link is named, since `serde_json` stands past it once it is read whole: on
            // the line after its own.
            reason: "a half turn for the straight link from `a` to `b` at line 8 column 1"
                .to_owned()
        })
    );
}

#[test]
fn a_field_the_format_does_not_name_is_not_a_tree() {
    let objects_of_the_format = [
        "",
        "/passives/spells1",
        "/passives/spells2/unlockedBy",
        "/links/0",
        "/links/1/curveCentre",
        "/classes/Witch",
        "/classes/Witch/replacements/spells1",
        "/classes/Witch/ascendancies/Witch1",
    ];
    for pointer in objects_of_the_format {
        let mut tree = witch_tree();
        let object = tree.pointer_mut(pointer).unwrap().as_object_mut().unwrap();
        object.insert("isBlighted".to_owned(), json!(true));
        assert!(is_not_a_tree(&tree.to_string()), "{pointer}");
    }
}

#[test]
fn the_reason_of_a_text_that_is_not_a_tree_is_where_its_reading_stopped() {
    let text = "{\n\"passives\":{\n\"spells1\":{\"x\":0,\"y\":0,\"kind\":\"small\",\"colour\":\"red\"}\n},\n\"links\":[],\n\"classes\":{}\n}";

    assert_eq!(
        PassiveTree::read(text),
        Err(TreeError::NotATree {
            reason: "unknown field `colour`, expected one of `x`, `y`, `kind`, `iconIndex`, \
                     `ascendancy`, `unlockedBy`, `hidesItsLinks`, `costsNoPoint` at line 3 column 46"
                .to_owned()
        })
    );
}

#[test]
fn an_error_says_what_is_wrong_and_which_part_of_the_tree_names_it() {
    let unknown_passive = |named_by| TreeError::UnknownPassive {
        id: "spells9".to_owned(),
        named_by,
    };
    let sentences = [
        TreeError::NotATree {
            reason: "expected value at line 1 column 1".to_owned(),
        },
        unknown_passive(TreePart::Link {
            from: "spells9".to_owned(),
            to: "spells1".to_owned(),
        }),
        unknown_passive(TreePart::Passive {
            id: "spells2".to_owned(),
        }),
        unknown_passive(TreePart::Class {
            name: "Witch".to_owned(),
        }),
        TreeError::UnknownAscendancy {
            id: "Witch2".to_owned(),
            named_by: TreePart::Ascendancy {
                id: "Witch1b".to_owned(),
            },
        },
    ]
    .map(|error| error.to_string());

    assert_eq!(
        sentences,
        [
            "not a passive tree: expected value at line 1 column 1",
            "an unknown passive `spells9`, named by the link from `spells9` to `spells1`",
            "an unknown passive `spells9`, named by the passive `spells2`",
            "an unknown passive `spells9`, named by the class `Witch`",
            "an unknown ascendancy `Witch2`, named by the ascendancy `Witch1b`",
        ]
    );
}
