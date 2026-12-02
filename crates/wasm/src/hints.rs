//! The hints of the inventory as the interface reads them: a hint on its slot and the item it
//! names.

use pathweaver_build_file::{HintItem, HintOnSlot};
use serde::Serialize;
use tsify::Tsify;

/// A hint on its slot, [`HintOnSlot`] as the interface reads it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct SlotHint {
    /// The `inventory_id` of the slot, such as `Weapon1`.
    pub slot: String,
    pub item: HintedItem,
}

/// The item a hint names, [`HintItem`] as the interface reads it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(
    tag = "kind",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum HintedItem {
    /// Its `unique_name`.
    Unique { name: String },
    /// Without a unique: the first line of its text, without its markup.
    Named { name: String },
    /// A hint without a unique nor a text, or whose name shows nothing: its `shown_name` is
    /// none, as `HintItem::names_an_item` reads it.
    Unnamed,
}

impl From<HintOnSlot<'_>> for SlotHint {
    fn from(hint: HintOnSlot<'_>) -> Self {
        let HintOnSlot { slot, item } = hint;
        Self {
            slot: slot.to_owned(),
            item: item.into(),
        }
    }
}

impl From<HintItem<'_>> for HintedItem {
    fn from(item: HintItem<'_>) -> Self {
        match (item, item.shown_name()) {
            (HintItem::Unique(_), Some(name)) => Self::Unique { name },
            (HintItem::Named(_), Some(name)) => Self::Named { name },
            (HintItem::Unique(_) | HintItem::Named(_), None) | (HintItem::Unnamed, _) => {
                Self::Unnamed
            }
        }
    }
}
