//! The passive tree as the interface draws it (`specs.md`, Passive tree): what the tree draws,
//! without a build or for one, given whole in one crossing rather than a passive or a link at
//! a time.

use pathweaver_passive_tree::TurnWay;
use serde::Serialize;
use tsify::Tsify;

/// The passives and the links the tree draws, [`pathweaver_passive_tree::DrawnTree`] as the
/// interface reads it.
#[derive(Debug, Clone, PartialEq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct DrawnTree {
    /// Sorted by the id a build file names them by.
    pub passives: Vec<DrawnPassive>,
    /// In the order of their file.
    pub links: Vec<DrawnLink>,
}

/// A passive the tree draws, at its position in the units of the tree, `x` to the right and
/// `y` down from its centre, as the build it is drawn for has it: a passive the class or the
/// ascendancy of the build has another in place of crosses as that other.
#[derive(Debug, Clone, PartialEq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct DrawnPassive {
    pub x: f64,
    pub y: f64,
    pub kind: PassiveKind,
    /// The index of its icon in the sheets of the icons of the version; none for the kinds the
    /// tree draws by their frame alone, a jewel socket and the starts.
    pub icon_index: Option<u32>,
    /// The id its name and its stats are found by in the texts of the passives.
    pub texts_id: String,
    pub offer: PassiveOffer,
}

/// The builds the game offers a passive to, which its frames show,
/// [`pathweaver_passive_tree::PassiveOffer`] as the interface reads it: without the id of the
/// ascendancy, the tree drawing those of the build alone.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub enum PassiveOffer {
    EveryBuild,
    /// The builds of its ascendancy, the passive one of its own, at the centre of the tree.
    ItsAscendancy,
    /// The builds of one ascendancy alone, the passive among those of every class: the
    /// passives of the Oracle.
    OneAscendancyAlone,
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
        use pathweaver_passive_tree::PassiveKind as CorePassiveKind;
        match kind {
            CorePassiveKind::Small => Self::Small,
            CorePassiveKind::Attribute => Self::Attribute,
            CorePassiveKind::Notable => Self::Notable,
            CorePassiveKind::Keystone => Self::Keystone,
            CorePassiveKind::JewelSocket => Self::JewelSocket,
            CorePassiveKind::ClassStart => Self::ClassStart,
            CorePassiveKind::AscendancyStart => Self::AscendancyStart,
        }
    }
}

impl From<pathweaver_passive_tree::PassiveOffer<'_>> for PassiveOffer {
    fn from(offer: pathweaver_passive_tree::PassiveOffer<'_>) -> Self {
        use pathweaver_passive_tree::PassiveOffer as CorePassiveOffer;
        match offer {
            CorePassiveOffer::EveryBuild => Self::EveryBuild,
            CorePassiveOffer::ItsAscendancy(_) => Self::ItsAscendancy,
            CorePassiveOffer::OneAscendancyAlone(_) => Self::OneAscendancyAlone,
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
            texts_id: passive.texts_id().to_owned(),
            offer: passive.tree_passive.offer().into(),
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
            from: from.0,
            to: to.0,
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

#[cfg(test)]
mod tests;
