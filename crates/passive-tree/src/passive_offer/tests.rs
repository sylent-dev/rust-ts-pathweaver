use pathweaver_build_file::AscendancyPassives;

use crate::fixtures::witch_tree;
use crate::{PassiveCondition, PassiveKind, PassiveOffer, PassiveTree, TreePassive, TreePosition};

/// A small passive of this ascendancy, if any, behind this condition, if any.
fn passive(ascendancy: Option<&str>, unlocked_by: Option<PassiveCondition>) -> TreePassive {
    TreePassive {
        id: "bears1".to_owned(),
        position: TreePosition { x: 0.0, y: 0.0 },
        kind: PassiveKind::Small,
        icon_index: None,
        ascendancy: ascendancy.map(str::to_owned),
        unlocked_by,
        hides_its_links: false,
        costs_no_point: false,
    }
}

/// The condition of a passive behind `bears2`, for the builds of this ascendancy, if any.
fn behind_a_passive(ascendancy: Option<&str>) -> PassiveCondition {
    PassiveCondition {
        ascendancy: ascendancy.map(str::to_owned),
        passives: vec!["bears2".to_owned()],
    }
}

#[test]
fn a_passive_without_an_ascendancy_is_offered_to_every_build() {
    assert_eq!(passive(None, None).offer(), PassiveOffer::EveryBuild);
    // Behind other passives alone, which any build can take first.
    assert_eq!(
        passive(None, Some(behind_a_passive(None))).offer(),
        PassiveOffer::EveryBuild
    );
}

#[test]
fn a_passive_of_an_ascendancy_is_offered_to_its_ascendancy() {
    assert_eq!(
        passive(Some("Druid1"), None).offer(),
        PassiveOffer::ItsAscendancy("Druid1")
    );
    // Its own ascendancy first, were its condition to name another: it is drawn with the
    // passives of its ascendancy (none at 0.5.5).
    assert_eq!(
        passive(Some("Druid1"), Some(behind_a_passive(Some("Druid2")))).offer(),
        PassiveOffer::ItsAscendancy("Druid1")
    );
}

#[test]
fn a_passive_of_every_class_behind_an_ascendancy_is_offered_to_that_ascendancy_alone() {
    assert_eq!(
        passive(None, Some(behind_a_passive(Some("Druid1")))).offer(),
        PassiveOffer::OneAscendancyAlone("Druid1")
    );
}

#[test]
fn the_tree_tells_the_own_passives_of_an_ascendancy_from_the_others() {
    let tree = PassiveTree::read(&witch_tree().to_string()).unwrap();
    let ascendancy_passives: &dyn AscendancyPassives = &tree;

    let ids = ["AscendancyWitch1Start", "spells1", "spells2", "unknown"];
    let told: Vec<bool> = ids
        .iter()
        .map(|id| ascendancy_passives.is_of_an_ascendancy(id))
        .collect();

    // A passive of every class, one offered to one ascendancy alone among them, and an id the
    // tree doesn't have are of none.
    assert_eq!(told, [true, false, false, false]);
}
