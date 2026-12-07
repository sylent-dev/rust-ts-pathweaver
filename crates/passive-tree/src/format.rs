//! What `tree.json` holds, type for type as `web/src/lib/game-data/format.ts` writes it
//! (`PassiveTree`). A field the file writes and these types don't name stops the reading, and so
//! does a field they need and the file doesn't write, so that the converter and the core can't
//! drift apart unseen.

use std::collections::BTreeMap;

use serde::Deserialize;

/// What a passive of the tree is, which its frame shows (`specs.md`, Passive tree).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum PassiveKind {
    Small,
    /// A small passive whose attribute the player chooses.
    Attribute,
    Notable,
    Keystone,
    JewelSocket,
    /// Where the passives of a class are taken from: it costs no point, and a build file may
    /// still name it.
    ClassStart,
    /// Where the passives of an ascendancy are taken from: it costs no point, and a build file
    /// may name it or not.
    AscendancyStart,
}

/// The kinds of the passives a class or an ascendancy has another in place of, and of that
/// other.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum ReplaceableKind {
    Small,
    Notable,
}

impl From<ReplaceableKind> for PassiveKind {
    fn from(kind: ReplaceableKind) -> Self {
        match kind {
            ReplaceableKind::Small => Self::Small,
            ReplaceableKind::Notable => Self::Notable,
        }
    }
}

/// A position in the tree, in the units of the tree export, `x` to the right and `y` down from
/// the centre of the tree.
#[derive(Debug, Clone, Copy, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct TreePosition {
    pub x: f64,
    pub y: f64,
}

/// What a build must have for the game to offer it a passive: the passives named, all taken,
/// and the ascendancy named when there is one (the passives of the Oracle).
#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct PassiveCondition {
    /// The id of the ascendancy of the build, such as `Druid1`; none when any will do.
    pub ascendancy: Option<String>,
    /// The ids of the passives to take first.
    pub passives: Vec<String>,
}

/// A passive of the tree, at its position, and what it is; a passive of an ascendancy at the
/// position the tree draws it at, around its centre (`specs.md`, Passive tree).
#[derive(Debug, Clone, PartialEq)]
pub struct TreePassive {
    /// The id a build file names it by, such as `projectiles15`.
    pub id: String,
    pub position: TreePosition,
    pub kind: PassiveKind,
    /// The index of its icon in the sheets of the icons of the version; none for the kinds the
    /// tree draws by their frame alone, a jewel socket and the starts.
    pub icon_index: Option<u32>,
    /// The id of its ascendancy, such as `Ranger1`; none for a passive of the tree of every
    /// class, which the game may still offer to one ascendancy alone (`unlocked_by`).
    pub ascendancy: Option<String>,
    /// None for a passive the game offers to every build.
    pub unlocked_by: Option<PassiveCondition>,
    /// Whether the game doesn't draw its links, which the tree holds as the others.
    pub hides_its_links: bool,
    /// `costsNoPoint` of `tree.json`: whether it is free, or an option of a choice of an
    /// ascendancy, whose notable costs the point. The starts, which cost none either, don't
    /// write it: [`TreePassive::costs_a_point`] holds the whole rule.
    pub(crate) costs_no_point: bool,
}

impl TreePassive {
    /// Whether a build spends a point to take it: not for a start, nor for a free passive or an
    /// option of a choice of an ascendancy, whose notable costs the point.
    #[must_use]
    pub fn costs_a_point(&self) -> bool {
        match self.kind {
            PassiveKind::ClassStart | PassiveKind::AscendancyStart => false,
            PassiveKind::Small
            | PassiveKind::Attribute
            | PassiveKind::Notable
            | PassiveKind::Keystone
            | PassiveKind::JewelSocket => !self.costs_no_point,
        }
    }
}

/// A passive as `tree.json` writes it, under its id.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub(crate) struct FilePassive {
    x: f64,
    y: f64,
    kind: PassiveKind,
    icon_index: Option<u32>,
    pub(crate) ascendancy: Option<String>,
    pub(crate) unlocked_by: Option<PassiveCondition>,
    #[serde(default)]
    hides_its_links: bool,
    #[serde(default)]
    costs_no_point: bool,
}

impl FilePassive {
    /// The passive of the tree, with the id its file writes it under.
    pub(crate) fn into_tree_passive(self, id: String) -> TreePassive {
        TreePassive {
            id,
            position: TreePosition {
                x: self.x,
                y: self.y,
            },
            kind: self.kind,
            icon_index: self.icon_index,
            ascendancy: self.ascendancy,
            unlocked_by: self.unlocked_by,
            hides_its_links: self.hides_its_links,
            costs_no_point: self.costs_no_point,
        }
    }
}

/// A way to turn around a point as the screen shows it, `y` down: clockwise from right to
/// down.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum TurnWay {
    Clockwise,
    Anticlockwise,
}

/// The curve of a link: the circle it follows between its two passives, and its way round it.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct LinkCurve {
    /// The centre of the circle, both passives as far from it.
    pub centre: TreePosition,
    /// The way the link turns around its centre, from its first passive to its second, when
    /// the two face each other across it: along half a circle, either way is as short. None
    /// for every other link, which takes the short way round.
    pub half_turn: Option<TurnWay>,
}

/// A link between two passives of the tree, by their ids, in the direction the tree export
/// gives.
#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(try_from = "FileLink")]
pub struct TreeLink {
    pub from: String,
    pub to: String,
    /// None for a straight link.
    pub curve: Option<LinkCurve>,
}

/// A link as `tree.json` writes it: its curve as two fields, the second only with the first.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct FileLink {
    from: String,
    to: String,
    curve_centre: Option<TreePosition>,
    half_turn: Option<TurnWay>,
}

impl TryFrom<FileLink> for TreeLink {
    /// Why the link isn't one of the format, with its two passives: `serde_json` adds where
    /// its reading stood, which is past the link.
    type Error = String;

    fn try_from(link: FileLink) -> Result<Self, Self::Error> {
        let FileLink {
            from,
            to,
            curve_centre,
            half_turn,
        } = link;
        let curve = match (curve_centre, half_turn) {
            (Some(centre), half_turn) => Some(LinkCurve { centre, half_turn }),
            (None, None) => None,
            (None, Some(_)) => {
                return Err(format!(
                    "a half turn for the straight link from `{from}` to `{to}`"
                ));
            }
        };
        Ok(Self { from, to, curve })
    }
}

/// The passive a class or an ascendancy has in place of another, at its position and with its
/// links: another name and other stats, sometimes another kind. A build file names the passive
/// replaced.
#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct ReplacementPassive {
    /// Its id, such as `spell_and_minion_damage1`, the id of no passive of the tree: its texts
    /// are found by it.
    pub id: String,
    pub kind: ReplaceableKind,
    /// The index of its icon in the sheets of the icons of the version.
    pub icon_index: u32,
}

/// The passives a class or an ascendancy has in place of others, by the id of the passive
/// replaced.
pub type Replacements = BTreeMap<String, ReplacementPassive>;

/// An ascendancy of a class, by what its builds have that the tree doesn't say of its passives.
#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct TreeAscendancy {
    /// The id of the ascendancy whose passives it has, for an ascendancy without a passive of
    /// its own (`Witch3` for `Witch3b`, the Abyssal Lich); none when it has its own, the
    /// passives of the tree that name it.
    pub passives_of: Option<String>,
    #[serde(default)]
    pub replacements: Replacements,
}

/// A class of the tree: where it starts, its ascendancies, and the passives it alone has.
#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct TreeClass {
    /// The id of the passive it starts from, the same for two classes.
    pub start: String,
    /// Its ascendancies by their id, such as `Witch3b`.
    pub ascendancies: BTreeMap<String, TreeAscendancy>,
    #[serde(default)]
    pub replacements: Replacements,
}

/// The whole of `tree.json`, before its ids are checked.
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub(crate) struct TreeFile {
    /// The passives a build can name, by their id.
    pub(crate) passives: BTreeMap<String, FilePassive>,
    pub(crate) links: Vec<TreeLink>,
    /// The classes a build can be of, by their name, such as `Witch`.
    pub(crate) classes: BTreeMap<String, TreeClass>,
}
