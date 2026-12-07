use std::collections::BTreeSet;
use std::f64::consts::{FRAC_PI_2, PI};

use serde_json::{Value, json};

use crate::fixtures::witch_tree;
use crate::{
    DrawnLink, DrawnPlace, DrawnTree, LinkArc, PassiveKind, PassiveTree, TreePosition, TurnWay,
};

/// The tree of the passives and the links given, written as in `tree.json`, with the Druid,
/// its Oracle, `Druid1`, and its Shaman, `Druid2`.
fn tree_of(passives: &Value, links: &Value) -> PassiveTree {
    let ascendancies = json!({"Druid1": {}, "Druid2": {}});
    let classes = json!({"Druid": {"start": "start", "ascendancies": ascendancies}});
    let file = json!({"passives": passives, "links": links, "classes": classes});
    PassiveTree::read(&file.to_string()).unwrap()
}

/// The ids of the passives drawn, in their order.
fn drawn_ids<'tree>(drawn: &DrawnTree<'tree>) -> Vec<&'tree str> {
    let passives = drawn.passives.iter();
    passives
        .map(|passive| passive.tree_passive.id.as_str())
        .collect()
}

/// The links drawn, each by the ids of its two passives.
fn drawn_link_ids<'tree>(drawn: &DrawnTree<'tree>) -> Vec<(&'tree str, &'tree str)> {
    let ids = drawn_ids(drawn);
    let links = drawn.links.iter();
    links
        .map(|link| (ids[link.from.0], ids[link.to.0]))
        .collect()
}

/// A small passive of every class at the centre of the tree, as `tree.json` writes one.
fn small() -> Value {
    json!({"x": 0, "y": 0, "kind": "small"})
}

/// A tree of the Druid whose links cross from its ascendancies to the rest of the tree: its start
/// leads to a passive of every class, to a passive behind another, to the Oracle, to the Shaman
/// and to a passive the game offers to the Oracle alone; a passive of the Oracle is linked to a
/// passive of every class; and a passive has no link.
fn druid_tree_with_links_across_the_ascendancy() -> PassiveTree {
    tree_of(
        &json!({
            "start": {"x": 0, "y": 0, "kind": "classStart"},
            "bears1": small(),
            "bears2": {"x": 0, "y": 0, "kind": "notable", "unlockedBy": {"passives": ["bears1"]}},
            "AscendancyDruid1Start": {
                "x": 0, "y": 0, "kind": "ascendancyStart", "ascendancy": "Druid1"
            },
            "AscendancyDruid1Small1": {"x": 0, "y": 0, "kind": "small", "ascendancy": "Druid1"},
            "AscendancyDruid2Start": {
                "x": 0, "y": 0, "kind": "ascendancyStart", "ascendancy": "Druid2"
            },
            "oracle1": {
                "x": 0, "y": 0, "kind": "small",
                "unlockedBy": {"ascendancy": "Druid1", "passives": []}
            },
            "anoint1": {"x": 0, "y": 0, "kind": "notable"}
        }),
        &json!([
            {"from": "start", "to": "bears1"},
            {"from": "start", "to": "AscendancyDruid1Start"},
            {"from": "start", "to": "AscendancyDruid2Start"},
            {"from": "AscendancyDruid1Start", "to": "AscendancyDruid1Small1"},
            {"from": "AscendancyDruid1Small1", "to": "bears2"},
            {"from": "bears2", "to": "bears1"},
            {"from": "bears1", "to": "oracle1"}
        ]),
    )
}

#[test]
fn the_passives_of_every_build_are_drawn_sorted_by_id() {
    let tree = druid_tree_with_links_across_the_ascendancy();

    // Neither those of the Oracle and of the Shaman, nor the one the game offers to the Oracle
    // alone, nor the one without a link; a passive behind another is drawn as any passive.
    assert_eq!(
        drawn_ids(&tree.drawn_without_a_build()),
        ["bears1", "bears2", "start"]
    );
}

#[test]
fn a_link_is_drawn_between_two_passives_drawn_by_their_places_among_them() {
    let tree = druid_tree_with_links_across_the_ascendancy();

    let drawn = tree.drawn_without_a_build();
    // In the direction and the order of the file; by places among the passives drawn, where
    // the tree has the passives of the ascendancies before these.
    assert_eq!(
        drawn.links,
        [
            DrawnLink {
                from: DrawnPlace(2),
                to: DrawnPlace(0),
                arc: None
            },
            DrawnLink {
                from: DrawnPlace(1),
                to: DrawnPlace(0),
                arc: None
            },
        ]
    );
    assert_eq!(
        drawn_link_ids(&drawn),
        [("start", "bears1"), ("bears2", "bears1")]
    );
}

/// What the tree draws for a build of this ascendancy that takes these passives.
fn drawn_for<'tree>(
    tree: &'tree PassiveTree,
    ascendancy_id: &str,
    ids_of_passives_taken: &[&str],
) -> DrawnTree<'tree> {
    let ids_of_passives_taken = BTreeSet::from_iter(ids_of_passives_taken.iter().copied());
    tree.drawn_for_a_build(Some(ascendancy_id), &ids_of_passives_taken)
}

#[test]
fn a_build_draws_the_passives_of_its_ascendancy_with_those_of_every_build() {
    let tree = druid_tree_with_links_across_the_ascendancy();

    // The Oracle, the passive the game offers to it alone among them.
    assert_eq!(
        drawn_ids(&drawn_for(&tree, "Druid1", &[])),
        [
            "AscendancyDruid1Small1",
            "AscendancyDruid1Start",
            "bears1",
            "bears2",
            "oracle1",
            "start"
        ]
    );
    assert_eq!(
        drawn_ids(&drawn_for(&tree, "Druid2", &[])),
        ["AscendancyDruid2Start", "bears1", "bears2", "start"]
    );
}

#[test]
fn a_passive_the_game_does_not_offer_to_the_ascendancy_of_a_build_is_not_drawn_when_taken() {
    let tree = druid_tree_with_links_across_the_ascendancy();

    let a_shaman_with_passives_of_the_oracle =
        drawn_for(&tree, "Druid2", &["AscendancyDruid1Small1", "oracle1"]);
    assert_eq!(
        drawn_ids(&a_shaman_with_passives_of_the_oracle),
        ["AscendancyDruid2Start", "bears1", "bears2", "start"]
    );
}

#[test]
fn a_passive_without_a_link_is_drawn_for_a_build_that_takes_it() {
    let tree = druid_tree_with_links_across_the_ascendancy();

    assert_eq!(
        drawn_ids(&drawn_for(&tree, "Druid2", &["anoint1", "bears1"])),
        [
            "AscendancyDruid2Start",
            "anoint1",
            "bears1",
            "bears2",
            "start"
        ]
    );
    // Whatever its ascendancy, were its file to name none.
    let taken = BTreeSet::from(["anoint1"]);
    assert_eq!(
        drawn_ids(&tree.drawn_for_a_build(None, &taken)),
        ["anoint1", "bears1", "bears2", "start"]
    );
}

#[test]
fn a_build_of_an_ascendancy_the_tree_does_not_have_draws_the_passives_of_every_build() {
    let tree = druid_tree_with_links_across_the_ascendancy();

    let of_an_unknown_ascendancy = drawn_for(&tree, "Druid9", &["AscendancyDruid1Small1"]);
    assert_eq!(of_an_unknown_ascendancy, tree.drawn_without_a_build());
    let without_an_ascendancy = tree.drawn_for_a_build(None, &BTreeSet::new());
    assert_eq!(without_an_ascendancy, tree.drawn_without_a_build());
}

#[test]
fn no_link_is_drawn_between_an_ascendancy_and_the_rest_of_the_tree() {
    let tree = druid_tree_with_links_across_the_ascendancy();

    // Neither from the start of the class to that of the ascendancy, nor from a passive of
    // the ascendancy to a passive of every class; the passive the game offers to the Oracle
    // alone is of the rest of the tree, linked as any other.
    assert_eq!(
        drawn_link_ids(&drawn_for(&tree, "Druid1", &[])),
        [
            ("start", "bears1"),
            ("AscendancyDruid1Start", "AscendancyDruid1Small1"),
            ("bears2", "bears1"),
            ("bears1", "oracle1"),
        ]
    );
}

/// What each passive drawn is drawn as: the id a build names it by, then the id of its texts,
/// its kind and the index of its icon.
fn drawn_as<'tree>(
    drawn: &DrawnTree<'tree>,
) -> Vec<(&'tree str, &'tree str, PassiveKind, Option<u32>)> {
    let passives = drawn.passives.iter();
    passives
        .map(|passive| {
            let id = passive.tree_passive.id.as_str();
            (id, passive.texts_id(), passive.kind(), passive.icon_index())
        })
        .collect()
}

#[test]
fn a_passive_the_build_has_another_in_place_of_is_drawn_as_that_other() {
    let tree = PassiveTree::read(&witch_tree().to_string()).unwrap();

    // The Witch has a notable in place of the small passive `spells1`, and its `Witch1b`
    // another start for the ascendancy whose passives it has, drawn once taken: nothing links
    // it in this tree.
    assert_eq!(
        drawn_as(&drawn_for(&tree, "Witch1b", &["AscendancyWitch1Start"])),
        [
            (
                "AscendancyWitch1Start",
                "AscendancyAltWitch1Start",
                PassiveKind::Small,
                Some(9)
            ),
            ("spells1", "witch_spells1", PassiveKind::Notable, Some(10)),
            ("witch_start", "witch_start", PassiveKind::ClassStart, None),
        ]
    );
    // Without a build, each passive as the tree has it.
    assert_eq!(
        drawn_as(&tree.drawn_without_a_build()),
        [
            ("spells1", "spells1", PassiveKind::Small, Some(7)),
            ("witch_start", "witch_start", PassiveKind::ClassStart, None),
        ]
    );
}

#[test]
fn the_links_of_a_passive_that_hides_them_are_not_drawn() {
    let masterwork = json!({"x": 0, "y": 0, "kind": "notable", "hidesItsLinks": true});
    let tree = tree_of(
        &json!({
            "start": {"x": 0, "y": 0, "kind": "classStart"},
            "masterwork": masterwork,
            "armour1": small(),
            "armour2": small()
        }),
        &json!([
            {"from": "start", "to": "armour1"},
            {"from": "masterwork", "to": "armour1"},
            {"from": "armour2", "to": "masterwork"},
            {"from": "armour2", "to": "armour1"}
        ]),
    );

    let drawn = tree.drawn_without_a_build();
    // The passive itself is drawn: its links count, drawn or not.
    assert_eq!(
        drawn_ids(&drawn),
        ["armour1", "armour2", "masterwork", "start"]
    );
    assert_eq!(
        drawn_link_ids(&drawn),
        [("start", "armour1"), ("armour2", "armour1")]
    );
}

/// The arc of the one link of a tree, from a passive at `from` to a passive at `to`, around
/// `centre`, with the half turn its file writes, if any.
fn arc_between(
    (from, to): ((f64, f64), (f64, f64)),
    centre: (f64, f64),
    half_turn: Option<&str>,
) -> LinkArc {
    let passive_at = |(x, y): (f64, f64)| json!({"x": x, "y": y, "kind": "small"});
    let mut link =
        json!({"from": "from", "to": "to", "curveCentre": {"x": centre.0, "y": centre.1}});
    if let Some(half_turn) = half_turn {
        link["halfTurn"] = json!(half_turn);
    }
    let tree = tree_of(
        &json!({
            "start": {"x": 0, "y": 0, "kind": "classStart"},
            "from": passive_at(from),
            "to": passive_at(to)
        }),
        &json!([link]),
    );
    let drawn = tree.drawn_without_a_build();
    let [drawn_link] = drawn.links.as_slice() else {
        panic!("one link, not {:?}", drawn.links);
    };
    drawn_link.arc.unwrap()
}

/// The positions around the centre of the tree, ten units away: `y` goes down.
const RIGHT: (f64, f64) = (10.0, 0.0);
const BELOW: (f64, f64) = (0.0, 10.0);
const LEFT: (f64, f64) = (-10.0, 0.0);
const ABOVE: (f64, f64) = (0.0, -10.0);
const TREE_CENTRE: (f64, f64) = (0.0, 0.0);

/// The angles and the way of the arc between two positions around the centre of the tree.
fn turn_between(from: (f64, f64), to: (f64, f64)) -> (f64, f64, TurnWay) {
    let arc = arc_between((from, to), TREE_CENTRE, None);
    (arc.start_angle, arc.end_angle, arc.turn_way)
}

#[test]
fn a_curved_link_takes_the_short_way_round_its_centre() {
    assert_eq!(
        [
            turn_between(RIGHT, BELOW),
            turn_between(BELOW, RIGHT),
            turn_between(RIGHT, ABOVE),
            // Where the angle goes from −π to π: a quarter of a turn either way, whichever
            // angle is the larger.
            turn_between(ABOVE, LEFT),
            turn_between(LEFT, ABOVE),
        ],
        [
            (0.0, FRAC_PI_2, TurnWay::Clockwise),
            (FRAC_PI_2, 0.0, TurnWay::Anticlockwise),
            (0.0, -FRAC_PI_2, TurnWay::Anticlockwise),
            (-FRAC_PI_2, PI, TurnWay::Anticlockwise),
            (PI, -FRAC_PI_2, TurnWay::Clockwise),
        ]
    );
}

#[test]
fn a_link_turns_the_way_its_file_writes_for_half_a_circle() {
    let way_of = |half_turn| arc_between((RIGHT, LEFT), TREE_CENTRE, Some(half_turn)).turn_way;

    assert_eq!(way_of("clockwise"), TurnWay::Clockwise);
    assert_eq!(way_of("anticlockwise"), TurnWay::Anticlockwise);
    // The file says which links turn its way: a centre a little off half a circle, which the
    // rounding of the positions gives, doesn't turn the link the short way.
    let a_little_short_of_half_a_circle = ((10.0, 0.0), (-10.0, 0.01));
    assert_eq!(
        arc_between(
            a_little_short_of_half_a_circle,
            TREE_CENTRE,
            Some("anticlockwise")
        )
        .turn_way,
        TurnWay::Anticlockwise
    );
}

#[test]
fn an_arc_is_measured_from_its_centre_to_its_first_passive() {
    let centre = (100.0, -50.0);
    let from = (100.0, -30.0);
    let to = (130.0, -50.0);

    assert_eq!(
        arc_between((from, to), centre, None),
        LinkArc {
            centre: TreePosition { x: 100.0, y: -50.0 },
            radius: 20.0,
            start_angle: FRAC_PI_2,
            end_angle: 0.0,
            turn_way: TurnWay::Anticlockwise,
        }
    );
}
