//! What the tests of several modules share: two small trees written as in `tree.json` and a
//! build of the Oracle, the tree of the version of the game, a walk along the links, the
//! passives not drawn checked against the drawing, and the passives the changes of a level take.

use std::collections::BTreeSet;

use pathweaver_build_file::{Build, Change};
use serde_json::{Value, json};

use crate::{PassiveTree, TreeError};

/// The file of the version of the game the website shows, `GAME_VERSION` of
/// `web/src/lib/game-data/format.ts`.
const TREE_JSON: &str = include_str!("../../../web/src/lib/game-data/0.5.5/tree.json");

/// The tree of the version, read.
pub fn tree_of_the_version() -> PassiveTree {
    PassiveTree::read(TREE_JSON).unwrap()
}

/// The ids of the passives a walk along the links reaches from the passive `start`, itself
/// among them, through the passives `may_walk_through` lets it through alone.
pub fn ids_reached_from<'tree>(
    tree: &'tree PassiveTree,
    start: &'tree str,
    may_walk_through: impl Fn(&str) -> bool,
) -> BTreeSet<&'tree str> {
    let mut reached = BTreeSet::from([start]);
    let mut ids_to_walk_from = vec![start];
    while let Some(id) = ids_to_walk_from.pop() {
        for neighbour in tree.neighbours(id).unwrap() {
            if may_walk_through(&neighbour.id) && reached.insert(&neighbour.id) {
                ids_to_walk_from.push(&neighbour.id);
            }
        }
    }
    reached
}

/// A tree of one class, the Witch, that holds every field of the format and names each kind of
/// id from each part that can: four passives, two links, one of them along half a circle, an
/// ascendancy with a passive of its own and one with the passives of the other.
pub fn witch_tree() -> Value {
    json!({
        "passives": {
            "witch_start": {"x": 0, "y": -1442.83, "kind": "classStart"},
            "spells1": {"x": 12.5, "y": -1600, "kind": "small", "iconIndex": 7},
            "spells2": {
                "x": 80,
                "y": -1700,
                "kind": "notable",
                "iconIndex": 8,
                "unlockedBy": {"ascendancy": "Witch1", "passives": ["spells1"]},
                "hidesItsLinks": true,
                "costsNoPoint": true
            },
            "AscendancyWitch1Start": {
                "x": 0,
                "y": 0,
                "kind": "ascendancyStart",
                "ascendancy": "Witch1"
            }
        },
        "links": [
            {"from": "witch_start", "to": "spells1"},
            {
                "from": "spells2",
                "to": "spells1",
                "curveCentre": {"x": 46.25, "y": -1650},
                "halfTurn": "anticlockwise"
            }
        ],
        "classes": {
            "Witch": {
                "start": "witch_start",
                "ascendancies": {
                    "Witch1": {},
                    "Witch1b": {
                        "passivesOf": "Witch1",
                        "replacements": {
                            "AscendancyWitch1Start": {
                                "id": "AscendancyAltWitch1Start",
                                "kind": "small",
                                "iconIndex": 9
                            }
                        }
                    }
                },
                "replacements": {
                    "spells1": {"id": "witch_spells1", "kind": "notable", "iconIndex": 10}
                }
            }
        }
    })
}

/// Checks that the tree lists, among the passives it doesn't draw for a build, each passive the
/// build takes that the drawing leaves out, and none it draws: one rule for both, `label` naming
/// the build in a failure.
pub fn assert_listed_when_not_drawn(tree: &PassiveTree, build: &Build, label: &str) {
    let not_drawn = tree.passives_not_drawn(build);
    let drawn = tree.drawn_for(build);
    let ids_drawn: BTreeSet<&str> = drawn
        .passives
        .iter()
        .map(|passive| passive.tree_passive.id.as_str())
        .collect();
    for taking in build.passive_takings() {
        let id = taking.passive.id;
        let is_listed = not_drawn.iter().any(|passive| passive.id == id);
        assert_eq!(is_listed, !ids_drawn.contains(id), "{label}: {id}");
    }
}

/// The ids of the passives the changes of a build take at `level`, read along the tree, among
/// `ids_drawn`: those « New at N » and the window of « N changes » list, which the tree rings.
pub fn ids_taken_in_the_changes<'build>(
    tree: &PassiveTree,
    build: &'build Build,
    level: u32,
    ids_drawn: &BTreeSet<&str>,
) -> BTreeSet<&'build str> {
    let changes = build.changes_at(level, tree);
    let taken = changes.into_iter().filter_map(|change| {
        if let Change::PassivesTaken { passives, .. } = change {
            Some(passives.into_iter().map(|passive| passive.what))
        } else {
            None
        }
    });
    taken
        .flatten()
        .filter(|id| ids_drawn.contains(id))
        .collect()
}

/// What reading [`witch_tree`] gives once the value at `pointer` (a JSON pointer, such as
/// `/links/0/from`) is replaced by `replacement`.
pub fn read_witch_tree_with(pointer: &str, replacement: Value) -> Result<PassiveTree, TreeError> {
    let mut tree = witch_tree();
    *tree.pointer_mut(pointer).unwrap() = replacement;
    PassiveTree::read(&tree.to_string())
}

/// A tree of the Druid: its start, four passives of every class in a row, its Oracle (`Druid1`)
/// with its start, a small passive, a notable of a choice and an option of it, which costs no
/// point, its Shaman (`Druid2`) with a passive, a passive the game offers to the Oracle alone,
/// and a passive without a link.
pub fn druid_tree_with_a_choice_of_the_oracle() -> PassiveTree {
    PassiveTree::read(&druid_tree_with_a_choice_of_the_oracle_file().to_string()).unwrap()
}

/// The file of [`druid_tree_with_a_choice_of_the_oracle`], as `tree.json` writes it.
pub fn druid_tree_with_a_choice_of_the_oracle_file() -> Value {
    let small = |ascendancy: Option<&str>| {
        let mut passive = json!({"x": 0, "y": 0, "kind": "small"});
        if let Some(ascendancy) = ascendancy {
            passive["ascendancy"] = json!(ascendancy);
        }
        passive
    };
    json!({
        "passives": {
            "start": {"x": 0, "y": 0, "kind": "classStart"},
            "bears1": small(None),
            "bears2": small(None),
            "bears3": small(None),
            "bears4": small(None),
            "AscendancyDruid1Small1": small(Some("Druid1")),
            "AscendancyDruid1Start": {
                "x": 0, "y": 0, "kind": "ascendancyStart", "ascendancy": "Druid1"
            },
            "AscendancyDruid1Choice": {
                "x": 0, "y": 0, "kind": "notable", "ascendancy": "Druid1"
            },
            "AscendancyDruid1Option": {
                "x": 0, "y": 0, "kind": "small", "ascendancy": "Druid1", "costsNoPoint": true
            },
            "AscendancyDruid2Small1": small(Some("Druid2")),
            "oracle1": {
                "x": 0, "y": 0, "kind": "small",
                "unlockedBy": {"ascendancy": "Druid1", "passives": []}
            },
            "anoint1": {"x": 0, "y": 0, "kind": "notable"}
        },
        "links": [
            {"from": "start", "to": "bears1"},
            {"from": "bears1", "to": "bears2"},
            {"from": "bears2", "to": "bears3"},
            {"from": "bears3", "to": "bears4"},
            {"from": "bears4", "to": "oracle1"},
            {"from": "start", "to": "AscendancyDruid1Small1"},
            {"from": "AscendancyDruid1Start", "to": "AscendancyDruid1Small1"},
            {"from": "AscendancyDruid1Small1", "to": "AscendancyDruid1Choice"},
            {"from": "AscendancyDruid1Choice", "to": "AscendancyDruid1Option"},
            {"from": "start", "to": "AscendancyDruid2Small1"}
        ],
        "classes": {"Druid": {"start": "start", "ascendancies": {"Druid1": {}, "Druid2": {}}}}
    })
}

/// A build of the Oracle that takes these passives.
pub fn oracle_taking(passives: &Value) -> Build {
    let build = json!({"name": "An Oracle", "ascendancy": "Druid1", "passives": passives});
    Build::read(&build.to_string()).unwrap()
}
