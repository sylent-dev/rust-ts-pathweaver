//! The passive tree as the interface draws it (`specs.md`, Passive tree): the `tree.json` of a
//! version of the game read by the core, and what the tree draws of it, given whole in one
//! crossing rather than a passive or a link at a time.

use pathweaver_passive_tree::{PassiveTree, TreeError, TurnWay};
use serde::Serialize;
use tsify::{Ts, Tsify};
use wasm_bindgen::prelude::{JsError, wasm_bindgen};

/// The passives and the links the tree draws, [`pathweaver_passive_tree::DrawnTree`] as the
/// interface reads it.
#[derive(Debug, Clone, PartialEq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct DrawnTree {
    /// Sorted by id.
    pub passives: Vec<DrawnPassive>,
    /// In the order of their file.
    pub links: Vec<DrawnLink>,
}

/// A passive the tree draws, at its position in the units of the tree, `x` to the right and
/// `y` down from its centre.
#[derive(Debug, Clone, PartialEq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct DrawnPassive {
    pub x: f64,
    pub y: f64,
    pub kind: PassiveKind,
    /// The index of its icon in the sheets of the icons of the version; none for the kinds the
    /// tree draws by their frame alone, a jewel socket and the starts.
    pub icon_index: Option<u32>,
}

/// What a passive of the tree is, which its frame shows,
/// [`pathweaver_passive_tree::PassiveKind`] as the interface reads it, by the names of
/// `tree.json`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub enum PassiveKind {
    Small,
    /// A small passive whose attribute the player chooses.
    Attribute,
    Notable,
    Keystone,
    JewelSocket,
    ClassStart,
    AscendancyStart,
}

/// A link the tree draws between two passives, [`pathweaver_passive_tree::DrawnLink`] as the
/// interface reads it.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct DrawnLink {
    /// The place of its first passive among the passives drawn.
    pub from: usize,
    /// The place of its second passive among the passives drawn.
    pub to: usize,
    /// None for a straight link.
    pub arc: Option<LinkArc>,
}

/// The arc of a circle a curved link follows from its first passive to its second, as the
/// `arc` of a canvas takes it, [`pathweaver_passive_tree::LinkArc`] as the interface reads it:
/// the centre and the radius in the units of the tree, the angles in radians.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct LinkArc {
    pub centre_x: f64,
    pub centre_y: f64,
    pub radius: f64,
    /// The angle of the first passive seen from the centre.
    pub start_angle: f64,
    /// The angle of the second passive seen from the centre.
    pub end_angle: f64,
    /// Whether the link turns anticlockwise from the first angle to the second, on the screen.
    pub turns_anticlockwise: bool,
}

impl From<pathweaver_passive_tree::PassiveKind> for PassiveKind {
    fn from(kind: pathweaver_passive_tree::PassiveKind) -> Self {
        use pathweaver_passive_tree::PassiveKind as Kind;
        match kind {
            Kind::Small => Self::Small,
            Kind::Attribute => Self::Attribute,
            Kind::Notable => Self::Notable,
            Kind::Keystone => Self::Keystone,
            Kind::JewelSocket => Self::JewelSocket,
            Kind::ClassStart => Self::ClassStart,
            Kind::AscendancyStart => Self::AscendancyStart,
        }
    }
}

impl From<pathweaver_passive_tree::DrawnPassive<'_>> for DrawnPassive {
    fn from(passive: pathweaver_passive_tree::DrawnPassive<'_>) -> Self {
        let position = passive.tree_passive.position;
        Self {
            x: position.x,
            y: position.y,
            kind: passive.kind().into(),
            icon_index: passive.icon_index(),
        }
    }
}

impl From<pathweaver_passive_tree::LinkArc> for LinkArc {
    fn from(arc: pathweaver_passive_tree::LinkArc) -> Self {
        let pathweaver_passive_tree::LinkArc {
            centre,
            radius,
            start_angle,
            end_angle,
            turn_way,
        } = arc;
        Self {
            centre_x: centre.x,
            centre_y: centre.y,
            radius,
            start_angle,
            end_angle,
            turns_anticlockwise: match turn_way {
                TurnWay::Clockwise => false,
                TurnWay::Anticlockwise => true,
            },
        }
    }
}

impl From<pathweaver_passive_tree::DrawnLink> for DrawnLink {
    fn from(link: pathweaver_passive_tree::DrawnLink) -> Self {
        let pathweaver_passive_tree::DrawnLink { from, to, arc } = link;
        Self {
            from,
            to,
            arc: arc.map(LinkArc::from),
        }
    }
}

impl From<pathweaver_passive_tree::DrawnTree<'_>> for DrawnTree {
    fn from(drawn: pathweaver_passive_tree::DrawnTree<'_>) -> Self {
        let pathweaver_passive_tree::DrawnTree { passives, links } = drawn;
        Self {
            passives: passives.into_iter().map(DrawnPassive::from).collect(),
            links: links.into_iter().map(DrawnLink::from).collect(),
        }
    }
}

/// What the tree of the text of a `tree.json` draws when it reads no build, in plain Rust for
/// `cargo test`.
///
/// # Errors
///
/// Why the text isn't the passive tree of a version of the game.
pub fn drawn_tree(tree_json: &str) -> Result<DrawnTree, TreeError> {
    let tree = PassiveTree::read(tree_json)?;
    Ok(tree.drawn_without_a_build().into())
}

/// What the tree of the text of a `tree.json` draws when it reads no build: every passive and
/// every link of it, for the canvas of the page.
///
/// # Errors
///
/// When the text isn't the passive tree of a version of the game, with the words of the core
/// ([`TreeError`]). An exception, where a build file refused is a value: `tree.json` is a file
/// of Pathweaver, and one the core can't read is a bug of its converter or of its deployment,
/// which the page logs.
#[wasm_bindgen(js_name = drawnTree)]
pub fn drawn_tree_of_file(tree_json: &str) -> Result<Ts<DrawnTree>, JsError> {
    Ok(Ts::from_rust(&drawn_tree(tree_json)?)?)
}

#[cfg(test)]
mod tests;
