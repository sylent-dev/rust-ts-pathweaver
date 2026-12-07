//! The time and the memory the levels of a file as large as the reading allows take: as many
//! entries as it reads (`MAX_ENTRIES`), each as long as fit in its size (`MAX_BYTES`) where a
//! case needs it. A file of a stranger may be made to cost, and the core runs on the main
//! thread of the page. Run it with `cargo test --release -p pathweaver-build-file large_files --
//! --ignored --nocapture --test-threads=1`, one measure at a time: side by side, each slows the
//! other. The memory of a case is measured, and checked, only alone in its process, with its
//! number from 1 in `PATHWEAVER_CASE`: a process keeps the memory an earlier case gave back,
//! and adds little or none. From `crates/build-file`: `for case in $(seq 22); do
//! PATHWEAVER_CASE=$case cargo test --release -p pathweaver-build-file the_levels_of_a_file --
//! --ignored --nocapture --test-threads=1; done`.
//!
//! The measure is native. In the WebAssembly module of the page, the cases of short strings take
//! about as long (the review of 4g4c, 2026-11-28, read the ninth in 0.42 s natively and in
//! 0.48 s in the module); but two long strings are compared many times slower there: the case
//! of long notes opens in 23 ms natively and in 0.52 s in the page
//! (`web/src/lib/page/opening-cost.browser.spec.ts`), accepted by the owner on 2026-11-28; a
//! skill of an id of 500 KB with 69,048 supports took 4.7 s natively and 157 s in the module,
//! each sorted table comparing its id whole for each support, and an id of 200 bytes 0.24 s and
//! 0.42 s, so an entry of an id longer than `MAX_ID_BYTES` is ignored (`ignored.rs`), the
//! cases of a long id measuring an id at the bound and one past it. Since the limit of the
//! entries, the files of most cases hold a few tens of KB: the last case fills the size with the
//! notes of its entries, the costliest of what an entry carries (the second review of 4i2).

use std::fmt::Write;
use std::time::{Duration, Instant};

use crate::{
    Build, HIGHEST_LEVEL, LOWEST_LEVEL, MAX_BYTES, MAX_ENTRIES, MAX_ID_BYTES, WithoutTheTree,
};

/// The file of a case and the number of its entries.
struct MeasuredFile {
    text: String,
    entry_count: usize,
}

/// The number of the entries of the build of a text, however many: read past the limit of
/// [`Build::read`], which the cases are cut to.
fn entry_count_past_the_limit(text: &str) -> usize {
    crate::read_error::entry_count_of(&serde_json::from_str(text).unwrap())
}

/// A file of as many items as fit in it between `opening` and `closing`, and as the reading
/// allows ([`MAX_ENTRIES`]), each written by `item_of_number`: an item is an entry, or a skill
/// with its supports, each item of a case holding as many entries, which a file of its first
/// item and one of its first two items tell (an opening may end with a comma).
fn file_of(opening: &str, closing: &str, item_of_number: impl Fn(usize) -> String) -> MeasuredFile {
    let (first_item, second_item) = (item_of_number(0), item_of_number(1));
    let entry_count_with_the_first_item =
        entry_count_past_the_limit(&format!("{opening}{first_item}{closing}"));
    let entry_count_with_the_first_two_items =
        entry_count_past_the_limit(&format!("{opening}{first_item},{second_item}{closing}"));
    let entry_count_per_item =
        entry_count_with_the_first_two_items - entry_count_with_the_first_item;
    let entry_count_of_the_opening = entry_count_with_the_first_item - entry_count_per_item;
    let most_items = (MAX_ENTRIES - entry_count_of_the_opening) / entry_count_per_item;
    let mut text = opening.to_owned();
    let mut items_written = 0;
    while items_written < most_items {
        let next_item = item_of_number(items_written);
        if text.len() + next_item.len() + closing.len() + 1 > usize::try_from(MAX_BYTES).unwrap() {
            break;
        }
        if items_written > 0 {
            text.push(',');
        }
        text.push_str(&next_item);
        items_written += 1;
    }
    text.push_str(closing);
    let entry_count = entry_count_past_the_limit(&text);
    MeasuredFile { text, entry_count }
}

/// A file of as many entries of one of the lists of a build as fit in it.
fn list_of(part: &str, entry_of_number: impl Fn(usize) -> String) -> MeasuredFile {
    file_of(
        &format!(r#"{{"name":"Large","{part}":["#),
        "]}",
        entry_of_number,
    )
}

/// The cases of many entries, each written from its number: the first four give each entry a
/// thing of its own, the next four one thing with a note of its own on each entry, the ninth one
/// support whose note changes at every level beside those its other entries carry at all, the
/// tenth a snapshot whose skill stops and starts again the same at every level.
fn cases_of_many_entries() -> [MeasuredFile; 10] {
    let level = |number: usize| number % 100 + 1;
    [
        list_of("passives", |number| format!(r#""p{number}""#)),
        list_of("passives", |number| {
            format!(
                r#"{{"id":"p{number}","level_interval":[{},100]}}"#,
                level(number)
            )
        }),
        list_of("skills", |number| {
            format!(
                r#"{{"id":"s{number}","level_interval":[{},100],"additional_text":"n{number}","support_skills":["u{number}"]}}"#,
                level(number)
            )
        }),
        list_of("inventory_slots", |number| {
            let (slot, first) = (number % 100, number % 99 + 1);
            format!(
                r#"{{"inventory_id":"Slot{slot}","level_interval":[{first},{}],"additional_text":"Item {number}\nIts text"}}"#,
                first + 1
            )
        }),
        list_of("passives", |number| {
            format!(
                r#"{{"id":"p","level_interval":[{},100],"additional_text":"n{number}"}}"#,
                level(number)
            )
        }),
        list_of("skills", |number| {
            format!(
                r#"{{"id":"s","level_interval":[{},100],"additional_text":"n{number}"}}"#,
                level(number)
            )
        }),
        list_of("skills", |number| {
            format!(
                r#"{{"id":"s","support_skills":[{{"id":"u","level_interval":[{},100],"additional_text":"n{number}"}}]}}"#,
                level(number)
            )
        }),
        list_of("inventory_slots", |number| {
            format!(
                r#"{{"inventory_id":"Belt1","unique_name":"Item","level_interval":[{},100],"additional_text":"n{number}"}}"#,
                level(number)
            )
        }),
        file_of(
            r#"{"name":"Large","skills":[{"id":"s","support_skills":["#,
            "]}]}",
            |number| match number {
                0..100 => format!(
                    r#"{{"id":"u","level_interval":[{0},{0}],"additional_text":"x{0}"}}"#,
                    number + 1
                ),
                _ => format!(r#"{{"id":"u","additional_text":"n{number}"}}"#),
            },
        ),
        list_of("skills", |number| {
            format!(
                r#"{{"id":"s","level_interval":[{0},{0}],"additional_text":"n"}}"#,
                level(number)
            )
        }),
    ]
}

/// The cases where something turns at every level beside a long list, each a snapshot but
/// the third: a skill written for each level beside as many passives held at every level as
/// fit; one passive written for each level and listed again by every other entry; passives
/// that each start and stop at every other level, 50 entries each; a skill with a note of its
/// own on each entry, read beside its support, written for each level.
fn cases_of_turns_at_every_level() -> [MeasuredFile; 4] {
    let of_each_level = |id: &str| {
        let entries = (LOWEST_LEVEL..=HIGHEST_LEVEL)
            .map(|level| format!(r#"{{"id":"{id}","level_interval":[{level},{level}]}}"#));
        entries.collect::<Vec<String>>().join(",")
    };
    [
        file_of(
            &format!(
                r#"{{"name":"Large","skills":[{}],"passives":["#,
                of_each_level("s")
            ),
            "]}",
            |number| format!(r#""p{number}""#),
        ),
        file_of(
            &format!(r#"{{"name":"Large","passives":[{},"#, of_each_level("p")),
            "]}",
            |_| r#""p""#.to_owned(),
        ),
        list_of("passives", |number| {
            format!(
                r#"{{"id":"p{}","level_interval":[{1},{1}]}}"#,
                number / 50,
                number % 50 * 2 + 1
            )
        }),
        file_of(
            &format!(
                r#"{{"name":"Large","skills":[{{"id":"s","support_skills":[{}]}},"#,
                of_each_level("u")
            ),
            "]}",
            |number| format!(r#"{{"id":"s","additional_text":"n{number}"}}"#),
        ),
    ]
}

/// The cases where a turn costs the most, each the cheapest way to write it: a support whose
/// notes, the same at every level, come in another order at each, a snapshot; as many supports
/// as fit on a skill that comes and goes, each turning with it; the same on a skill that
/// stays, read beside them; a skill written for each level with the same 19 supports, a
/// snapshot (1,487 supports filled 1 MB before the limit of the entries).
fn cases_of_costly_turns() -> [MeasuredFile; 4] {
    let scattered = |number: usize| number * 2_654_435_769 % 1_000_003;
    let supports = |opening: &str| {
        file_of(
            &format!(
                r#"{{"name":"Large","passives":["p"],"skills":[{opening}{{"id":"s","level_interval":[2,50],"support_skills":["#
            ),
            "]}]}",
            |number| format!(r#""{number:x}""#),
        )
    };
    let the_same_supports = (0..19).map(|number| format!(r#""{number:x}""#));
    let the_same_supports = the_same_supports.collect::<Vec<String>>().join(",");
    [
        file_of(
            r#"{"name":"Large","skills":[{"id":"s","support_skills":["#,
            "]}]}",
            |number| match number {
                0..100 => format!(
                    r#"{{"id":"u","level_interval":[{0},{0}],"additional_text":"{1}"}}"#,
                    number + 1,
                    if number % 2 == 0 { "x" } else { "y" }
                ),
                100 => r#"{"id":"u","additional_text":"x"}"#.to_owned(),
                101 => r#"{"id":"u","additional_text":"y"}"#.to_owned(),
                _ => format!(r#"{{"id":"u","additional_text":"n{}"}}"#, scattered(number)),
            },
        ),
        supports(""),
        supports(r#""s","#),
        list_of("skills", |number| {
            format!(
                r#"{{"id":"s","level_interval":[{0},{0}],"support_skills":[{the_same_supports}]}}"#,
                number % 100 + 1
            )
        }),
    ]
}

/// The cases of a long id: a skill that comes and goes with as many supports as fit beside a
/// passive held at every level, each support comparing its skill in each sorted table, of an id
/// of the longest length an entry may have (`MAX_ID_BYTES`), then of an id of 500 KB, which an
/// entry ignored keeps from every table; passives each of an id of that longest length, alike
/// but for their last bytes, starting at every level.
fn cases_of_long_ids() -> [MeasuredFile; 3] {
    let supports_of_a_skill_named = |id: String| {
        file_of(
            &format!(
                r#"{{"name":"Large","passives":["p"],"skills":[{{"id":"{id}","level_interval":[2,50],"support_skills":["#
            ),
            "]}]}",
            |number| format!(r#""{number:x}""#),
        )
    };
    [
        supports_of_a_skill_named("s".repeat(MAX_ID_BYTES)),
        supports_of_a_skill_named("s".repeat(500 * 1024)),
        list_of("passives", |number| {
            let id_of_the_longest_length = format!("{}{number:06}", "p".repeat(MAX_ID_BYTES - 6));
            format!(
                r#"{{"id":"{id_of_the_longest_length}","level_interval":[{},100]}}"#,
                number % 100 + 1
            )
        }),
    ]
}

/// The case of long notes: one passive with a note of 475 bytes on each of its entries, alike but
/// for their last bytes, then the same passive alone at each level, so that each turn compares
/// its notes whole on both its sides: 25 ms when the second review of 4i2 found it, two and a half
/// times the slowest of the other cases.
fn cases_of_long_notes() -> [MeasuredFile; 1] {
    let entry_count_with_notes = MAX_ENTRIES - 100;
    [list_of("passives", |number| {
        if number < entry_count_with_notes {
            let note = format!("{}{number:05}", "n".repeat(470));
            format!(r#"{{"id":"p","additional_text":"{note}"}}"#)
        } else {
            let level = number - entry_count_with_notes + 1;
            format!(r#"{{"id":"p","level_interval":[{level},{level}]}}"#)
        }
    })]
}

/// The number of the one case to measure, alone in its process, when `PATHWEAVER_CASE` gives
/// one.
fn only_case() -> Option<usize> {
    let case_number_given = std::env::var("PATHWEAVER_CASE").ok();
    case_number_given.map(|case_number| case_number.parse().unwrap())
}

/// The cases to measure, each with its number from 1, those of many entries first, those of a
/// long id then of long notes last: all of them, or the one `PATHWEAVER_CASE` gives.
fn cases() -> Vec<(usize, MeasuredFile)> {
    let only_case_number = only_case();
    let cases = cases_of_many_entries().into_iter();
    let cases = cases.chain(cases_of_turns_at_every_level());
    let cases = cases.chain(cases_of_costly_turns());
    let cases = cases
        .chain(cases_of_long_ids())
        .chain(cases_of_long_notes());
    let numbered_cases = (1..).zip(cases);
    numbered_cases
        .filter(|(case_number, _)| {
            only_case_number.is_none_or(|only_case_number| only_case_number == *case_number)
        })
        .collect()
}

/// A line of `/proc/self/status`, where Linux tells the memory of the process, in kilobytes;
/// none on a system that doesn't tell it.
fn memory_in_kilobytes(status_line_start: &str) -> Option<u64> {
    let status = std::fs::read_to_string("/proc/self/status").ok()?;
    let status_line = status
        .lines()
        .find(|line| line.starts_with(status_line_start))?;
    status_line.split_whitespace().nth(1)?.parse().ok()
}

/// The most memory the levels of a case may add, alone in its process: the most one added
/// when measured, less than 1 MB, with room, to catch a table of the turns that grows again;
/// not what the page promises (58 MB before the limit of the entries).
const MOST_MEMORY_IN_KILOBYTES: u64 = 8 * 1024;

/// The memory the process holds now (`VmRSS`), from which the most it holds (`VmHWM`) is
/// counted again; none after another case, whose memory the process still holds.
fn memory_held_in_kilobytes() -> Option<u64> {
    only_case()?;
    std::fs::write("/proc/self/clear_refs", "5").ok()?;
    memory_in_kilobytes("VmRSS")
}

/// Measured on 2026-11-28 in release, natively, each file of 2,000 entries (`MAX_ENTRIES`), each
/// case alone in its process, in the order of the cases, the markers and whether the build is a
/// snapshot in one reading: 0.04 ms, 0.7 ms, 0.9 ms, 2.2 ms, 6.0 ms, 6.1 ms, 2.7 ms, 6.2 ms,
/// 9.8 ms and 0.2 ms for the cases of many entries; 0.06 ms, 0.15 ms, 0.9 ms and 0.5 ms for those
/// of turns at every level; 7.7 ms, 1.3 ms, 1.3 ms and 0.7 ms for those of costly turns; 1.3 ms,
/// 0.01 ms and 0.9 ms for those of a long id; 23 ms for that of long notes, the slowest, each turn
/// comparing its 900 KB of notes. The memory they add to what the process holds, on Linux:
/// less than 1 MB for each.
///
/// Since a passive is read in its other weapon sets beside each that turns, for a passive of an
/// ascendancy is one thing whatever its sets (5c6, its review, 2026-12-06), the cases of many
/// passives take about 1.3 ms more: 2.0 ms for the second (0.8 ms before, in the same run),
/// 2.2 ms for the thirteenth (1.0 ms), 2.3 ms for the twenty-first (1.0 ms); the slowest, of long
/// notes, 31 ms against 26 ms, within the noise of two runs.
///
/// Since each passive is counted in its group (`PassiveInGroup`, 5d1, its review, 2026-12-07),
/// the passives compared by their group alone and the notes read of those taken alone: 1.8 ms,
/// 2.1 ms, 2.1 ms and 23.6 ms for the second, the thirteenth, the twenty-first and the case of
/// long notes, against 1.8 ms, 2.0 ms, 2.0 ms and 23.7 ms on `main` in the same run. Tried and
/// left: the notes of every passive held gathered at both levels of each turn, 70 ms for the
/// case of long notes, three times as long, and 1.5 s to open it in the page.
///
/// Before the limit of the entries (4i2b), the files of 1 MB held up to 260,000 entries: the
/// slowest case read in 0.33 s and the costliest added 58 MB; the second case of a long id took
/// 3.2 s and 19 MB before its entry was ignored. The paragraphs below measured those files.
///
/// While the entries of the turns were kept in a list for each thing, and each thing as last
/// read in a sorted table of its own, the sixteenth and the seventeenth cases added 90 MB and
/// 96 MB; the twelfth and the eighteenth, of many entries for few things, 7.3 MB and 11 MB,
/// less than now. Tried and left: one list of the entries each with its thing, searched whole
/// at each reading, 33 ms for the thirteenth case and 13 MB for the twelfth, so each thing
/// read has a number that its entries carry.
///
/// While the markers were read, then whether the build is a snapshot, a snapshot was read
/// twice and the tables of the turns built twice for any build: 0.64 s for the fifteenth case,
/// 0.26 s for the sixteenth. While the notes of a thing were sorted each time two levels
/// compared them, the fifteenth case took 1.01 s and the ninth 0.42 s; kept sorted in each
/// thing held rather than behind its one pointer, they added 37 MB and 52 MB to the sixteenth
/// and the seventeenth. While the markers were read from the changes of every level gathered,
/// the sixth to the ninth cases added 23 MB, 15 MB, 14 MB and 45 MB, their notes copied at
/// every level, in the same time.
///
/// Before the turns of a build (`turning.rs`), each level where an entry starts or has just
/// stopped read the whole build and compared it with the level before, a snapshot read twice:
/// 27 ms, 0.36 s, 0.57 s, 16 ms, 0.16 s, 83 ms, 69 ms, 52 ms, 0.48 s and 21 ms; then 8.3 s,
/// 1.05 s, 12 ms and 0.55 s. Tried and left: reading both levels of a turn again took 0.75 s
/// on the ninth case, so a thing is kept as last read; the entries of every thing kept, 48 ms
/// on the first case, so only those of the things a level reads; a skill read again beside
/// its support that turns, 0.53 s on the fourteenth case, so it is kept as it was.
///
/// Before the sorted tables of `held_once`, 10,000 passives (90 KB) took 6.1 s, 20,000 took
/// 23 s, and a snapshot of 1 MB took 3.8 s while every level was read; with the notes of a
/// thing looked up in a list, the cases of one thing took 2.2 to 3.7 s.
#[test]
#[ignore = "a measure, to run in release"]
fn the_levels_of_a_file_of_the_most_entries_are_read_in_less_than_a_second() {
    let mut measured_lines = String::new();
    for (case_number, measured_file) in &cases() {
        let build = Build::read(&measured_file.text).unwrap();
        let entry_count = measured_file.entry_count;
        let memory_before = memory_held_in_kilobytes();
        // What the bridge reads of the levels of a file it opens.
        let start = Instant::now();
        let levels = build.changing_levels(&WithoutTheTree);
        let elapsed = start.elapsed();
        let memory_added = memory_in_kilobytes("VmHWM")
            .zip(memory_before)
            .map(|(highest, before)| highest.saturating_sub(before));
        let memory = memory_added.map_or("memory not measured".to_owned(), |added| {
            format!("{added} kB more")
        });
        writeln!(
            measured_lines,
            "{case_number}: {entry_count} entries, {} markers, a snapshot {}: {elapsed:?}, {memory}",
            levels.markers.len(),
            levels.is_snapshot()
        )
        .unwrap();
        assert!(elapsed < Duration::from_secs(1), "{measured_lines}");
        let within_the_most = memory_added.is_none_or(|added| added < MOST_MEMORY_IN_KILOBYTES);
        assert!(within_the_most, "{measured_lines}");
    }
    println!("{measured_lines}");
}

/// Measured on 2026-11-28 in release, natively, each file of 2,000 entries: 0.12 ms at most, then
/// reading what the build holds at each of the 100 levels, which counting it over them would take
/// at least, 26 ms at most (the case of long notes; 14 ms for the others). Before the limit of the
/// entries, on files of 1 MB of up to 260,000 entries, 14 ms at most, and 1.2 s level by level.
/// Since each entry is read as what it sets (`Setting`) before its levels are looked at, the note
/// of an entry that doesn't apply is read too: the fourth case took 5 ms level by level before, the
/// item of a hint its costly part, and the totals of the cases of one thing 0.2 to 0.6 ms less.
#[test]
#[ignore = "a measure, to run in release"]
fn the_totals_of_a_file_of_the_most_entries_are_counted_in_a_few_milliseconds() {
    let mut measured_lines = String::new();
    for (case_number, measured_file) in &cases() {
        let build = Build::read(&measured_file.text).unwrap();
        let entry_count = measured_file.entry_count;
        let start = Instant::now();
        let totals = build.held_totals();
        let elapsed = start.elapsed();
        let start = Instant::now();
        for level in LOWEST_LEVEL..=HIGHEST_LEVEL {
            std::hint::black_box(build.at_level(level));
        }
        let level_by_level = start.elapsed();
        writeln!(
            measured_lines,
            "{case_number}: {entry_count} entries, {totals:?}: {elapsed:?}, level by level {level_by_level:?}"
        )
        .unwrap();
        assert!(elapsed < Duration::from_millis(100), "{measured_lines}");
    }
    println!("{measured_lines}");
}

/// The window of « N changes » reads the changes of one level when it opens and at each level
/// the page moves to while it is open, the cursor dragged across the track included: the
/// slowest level of each case, read alone, without the levels before it.
///
/// Measured on 2026-11-28 in release, natively, each file of 2,000 entries: 0.7 ms at most (the
/// sixteenth, the seventeenth and the nineteenth cases, whose skill comes and goes with its
/// supports; 0.5 ms for the case of long notes). Before the limit of the entries, on files of 1 MB
/// of up to 260,000 entries, 92 ms at most, the costly turns reading their 139,797 supports twice,
/// and 1.7 s for the second case of a long id before its entry was ignored.
#[test]
#[ignore = "a measure, to run in release"]
fn the_changes_of_one_level_of_a_file_of_the_most_entries_are_read_in_less_than_a_fifth_of_a_second()
 {
    measure_the_slowest_level("changes", |build, level| {
        build.changes_at(level, &WithoutTheTree).len()
    });
}

/// The time the rows of the skills of one level take (`skill_rows.rs`), the changes of the level
/// included, which say what is new.
///
/// Measured on 2026-11-29 in release, natively, each file of 2,000 entries: 1.2 ms at most (the
/// seventeenth case, a skill that comes at 2 with its 1,998 supports beside the same skill held
/// at every level), the holds of the gems merged once a call (0.9 ms before them).
#[test]
#[ignore = "a measure, to run in release"]
fn the_skill_rows_of_one_level_of_a_file_of_the_most_entries_are_read_in_less_than_a_fifth_of_a_second()
 {
    measure_the_slowest_level("gems in their rows", |build, level| {
        let rows = build.skill_rows_at(level);
        rows.iter().map(|skill| 1 + skill.supports.len()).sum()
    });
}

/// Reads `read` at each level of each case, prints the slowest level of each with the number of
/// things it read (`what`), and checks it takes less than a fifth of a second.
fn measure_the_slowest_level(what: &str, read: impl Fn(&Build, u32) -> usize) {
    let mut measured_lines = String::new();
    for (case_number, measured_file) in &cases() {
        let build = Build::read(&measured_file.text).unwrap();
        let entry_count = measured_file.entry_count;
        let (mut slowest_time, mut slowest_level, mut read_count_of_the_slowest) =
            (Duration::ZERO, LOWEST_LEVEL, 0);
        for level in LOWEST_LEVEL..=HIGHEST_LEVEL {
            let start = Instant::now();
            let read_count = read(&build, level);
            let elapsed = start.elapsed();
            if elapsed > slowest_time {
                (slowest_time, slowest_level, read_count_of_the_slowest) =
                    (elapsed, level, read_count);
            }
        }
        writeln!(
            measured_lines,
            "{case_number}: {entry_count} entries, the slowest level {slowest_level} \
             ({read_count_of_the_slowest} {what}): {slowest_time:?}"
        )
        .unwrap();
        assert!(
            slowest_time < Duration::from_millis(200),
            "{measured_lines}"
        );
    }
    println!("{measured_lines}");
}
