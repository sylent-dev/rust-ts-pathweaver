# The texts of the interface in English, the reference language: every other language has
# the same messages. The syntax is Fluent's: https://projectfluent.org/fluent/guide/

app-name = Pathweaver
# The title of the page in the browser, its tab and its bookmarks.
app-page-title = { app-name } · Build viewer and planner for Path of Exile 2

## The band of the site, and the links that float over the first visit.

# The name a screen reader gives the links of the band of the site.
site-band = Site
# Shows the library, the builds opened in this browser.
site-my-library = My library
# Opens the page of questions.
site-faq = FAQ
# Opens a new issue on GitHub.
site-report-bug = Report a bug
# Opens the box of what the next versions bring, and names it.
site-whats-next = What's next
# The name a screen reader gives a link of the site, which opens in a new tab. $label (String): its words.
site-link-new-tab = { $label } (opens in a new tab)

## The line above the pages of the site (the first visit and the pages of text): Pathweaver is
## free, and the link to the page of its author on Ko-fi, where it takes gifts.

# The name a screen reader gives the line.
support-line = Support
support-line-free = Pathweaver is free.
support-line-link = Support it on Ko-fi

## The status bar, at the bottom of the page of a build and of the library: the version of the game
## whose data the website reads, then its links.

# The name a screen reader gives the bar.
status-bar = Status bar
# The game named, so that the version isn't taken for that of Pathweaver. $version (String): the
# version of the game, « 0.5.5 ».
status-bar-game-version = Path of Exile 2 · { $version }
status-bar-discord = Discord
# Opens the page of the author on Ko-fi, where Pathweaver takes gifts.
status-bar-support = Support

## The foot of the site, under the first visit and the pages of text: its links under four headings,
## the notice of Grinding Gear Games and the name of the author.

foot-help = Help
foot-legal = Legal
foot-project = Project
foot-other-tools = Other tools
foot-discord = Join us on Discord
foot-license = License AGPL 3.0
foot-source-code = Source code
# The name of the other tool of the author: a brand name, never translated.
foot-exile-market = Exile Market
# Under the name of the site, linking the site of its author.
foot-by-sylent = by Sylent
# The notice the developer docs of Grinding Gear Games ask every public application to show.
foot-notice = This product isn't affiliated with or endorsed by Grinding Gear Games in any way.

## The pages of text: the FAQ, the legal notice, and the way back to the home page under them.

# The way back to the home page, at the end of a page of text.
text-back-home = Back to the home page
# The title of the page of questions in the browser.
faq-page-title = { site-faq } · { app-name }
faq-title = Questions
# $link (String): faq-lead-link, a link to the Discord server of Sylent.
faq-lead = Yours isn't here? Ask on { $link }.
faq-lead-link = Discord, in #pw-help
faq-where-build-file = Where do I find a .build file?
faq-where-build-file-what = A .build file holds a build for the Build Planner of Path of Exile 2: its passive tree, its skills and its gear, level by level.
faq-where-build-file-sites = The sites of guides export them beside their builds: Mobalytics, Maxroll, poe.ninja. Some offer to copy its JSON instead.
faq-build-in-game = How do I get a .build file into the game?
faq-build-in-game-folder = Put it in the folder where Path of Exile 2 reads the builds of its Build Planner:
faq-sent-anywhere = Is my build sent anywhere?
# Two sentences, each on its line.
faq-sent-anywhere-no = No. Pathweaver reads your files in your browser, and your builds stay there.
faq-sent-anywhere-nothing = It has no account, no form and no statistics.
# The title of the page of the legal notice in the browser.
legal-page-title = { legal-title } · { app-name }
legal-title = Legal notice
legal-publisher = Publisher
legal-publisher-who = Sylent, a natural person, publishes this site on a non-professional basis.
legal-publisher-identity = As article 1-1, II of the law of 21 June 2004 (LCEN) allows, the publisher doesn't show their identity here: the host named below holds it, through the publisher's account.
# $link (String): legal-publisher-contact-link, a link to the issues of the repository.
legal-publisher-contact = To contact the publisher: { $link }.
legal-publisher-contact-link = open an issue on GitHub
legal-host = Host
# The host as Cloudflare names itself in its Terms of Use: never translated.
legal-host-name = Cloudflare, Inc.
legal-host-address = 101 Townsend Street, San Francisco, CA 94107, United States
legal-host-phone = +1 650 319 8930
legal-data = Personal data
legal-data-kept = Pathweaver reads your .build files in your browser and keeps your builds there: nothing is sent anywhere. It has no account, no form, no cookie and no statistics.
# $link (String): legal-data-host-link, a link to the privacy policy of Cloudflare.
legal-data-host = Cloudflare, which serves the site, sees the address of each visit to deliver its pages: { $link }.
legal-data-host-link = its privacy policy
legal-credits = Credits
legal-credits-fonts = Manrope and Archivo, under the SIL Open Font License.
legal-credits-tree = The passive tree from the data export of Grinding Gear Games.
# $link (String): legal-credits-mit, a link to the license of RePoE.
legal-credits-repoe = RePoE, © 2016 brather1ng, under the { $link }.
# $link (String): legal-credits-mit, a link to the license of Path of Building Community.
legal-credits-path-of-building = Path of Building Community, © 2016 David Gowor, under the { $link }.
legal-credits-mit = MIT License
legal-credits-game = Path of Exile and its images belong to Grinding Gear Games.

## The folders where the game reads the builds, in the FAQ and in the box of Download .build.

# The names of the systems over their folders, and on the switch of the box: never translated.
game-folder-windows = Windows
game-folder-linux = Linux
game-folder-other-library = Is the game in another Steam library? Start the same path from the folder of that library.
# The icon that copies a folder: its tooltip, and its name for a screen reader.
game-folder-copy = Copy the folder
# $system (String): game-folder-windows or game-folder-linux.
game-folder-copy-named = Copy the folder of { $system }
# The word that rises from the icon once clicked.
game-folder-copied = Copied
game-folder-copy-failed = Copy failed
# What a screen reader hears once a folder is copied.
game-folder-copied-heard = Folder copied
game-folder-watched = The game watches this folder: a file put there shows in its Build Planner.

## The home page at the first visit.

# The game, small, in capitals, over the title.
first-visit-game = Path of Exile 2
first-visit-title = Weave your path to level 100
# The three things a build shows, around the drop zone, in capitals.
first-visit-shows-tree = The passive tree
first-visit-shows-skills = The skills
first-visit-shows-gear = The gear

## The drop zone: a click chooses the files, the files dropped anywhere on the page open.

drop-zone-title = Add your first build
drop-zone-call = Drop a .build file here, or click to choose it
# While files are dragged over the page.
drop-zone-let-go = Let go to open it
# $count (Number): the files dragged over the page, from 1.
drop-zone-files-over =
    { $count ->
        [one] 1 file over the page
       *[other] { $count } files over the page
    }

## The library: the home page once a build was opened, every build opened in this browser.

library-title = My library
# Beside the title, in grey, once the library is read. $count (Number): the builds it lists, from 0.
library-count =
    { $count ->
        [one] 1 build
       *[other] { $count } builds
    } · the last opened first
# When a build of the library was opened last, at the right of its row. $time (String): the hour
# and the minutes, written as library-date-locale writes them.
library-opened-today = today, { $time }
library-opened-yesterday = yesterday, { $time }
# The language and region whose calendar writes the dates and the hours of the library, read by
# the browser (Intl): « 18:02 », « 12 Nov », « 12 Nov 2025 » in another year.
library-date-locale = en-GB
# The levels of a build in its row, after who wrote it and its ascendancy. $lowest (Number),
# $highest (Number): the levels its entries cover, the highest included.
library-levels = levels { $lowest }–{ $highest }
# The levels of a build that is the same at every level, in its row.
library-snapshot = snapshot
# Its ascendancy and its class, in its row. $ascendancy (String), $characterClass (String): their
# names in the game data.
library-ascendancy = { $ascendancy } ({ $characterClass })
# The bin at the right of a row, read by a screen reader and shown on its hover.
library-remove-label = Remove from the library
# The row whose bin was clicked asks, in its place. $name (String): the name of the build, cut to
# fit when it is long, never the words around it.
library-remove-ask = Remove “{ $name }” from the library for good?
# After the question, in grey, when the build is open in a tab.
library-remove-tab-closes = Its tab closes too.
library-remove = Remove
library-remove-cancel = Cancel
# Under the builds of the library.
library-kept-here = Your builds stay in this browser. Nothing is sent anywhere.

## The strip of the library: the drop zone low and wide, over the builds of the library.

drop-strip-title = Add a build
drop-strip-call = Drop .build files here, or click to choose them

## The sample build: beside Paste JSON, a dot between them, opens the sample of Pathweaver as a file dropped.

sample-open = Open a sample build

## Paste JSON: the drop zone become a field, where the JSON of a build pasted opens at once.

# Under the zone, a link in words.
paste-json = Paste JSON
# Under the field, in place of Paste JSON: gives the zone back.
paste-back = Drop a file instead
# The name of the field for a screen reader.
paste-field = The JSON of a build
paste-title = Paste the JSON of a build
paste-call = Ctrl+V: it opens at once · Esc: back to the files
# $reason (String): one of the refused- messages below, never refused-not-text nor
# refused-unreadable, which a text pasted can't be.
paste-refused = This text { $reason }

## The phone page: one message in place of every page, under 600 pixels. Never « computer »: a
## phone turned sideways is wider and shows the website.

phone-title = It needs a wider screen
# Under the title, in the weak grey, without a final dot.
phone-why = The passive tree needs room to unfold

## The band of the open builds, under the band of the site.

# The name a screen reader gives the band.
builds-band = Open builds
# The close button of a tab. $name (String): the name of the build, as its file writes it.
builds-close = Close { $name }
# The + at the end of the band: opens the choice of files of the system.
builds-add = Open .build files
# The name a screen reader gives « +N ▾ », which lists the builds the band has no tab for: it
# starts with what the button shows (+N), so that a voice names it as it reads.
# $count (Number): those builds, from 1.
builds-more =
    { $count ->
        [one] +1 more build
       *[other] +{ $count } more builds
    }

## The header of a build.

# Before the ascendancy, after a « · ». $author (String): as the file writes it.
build-by = by { $author }
# In the weak grey, in place of the name of a build that shows nothing (spaces, marks of direction).
# Also the name of its file once downloaded, before « .build ».
build-untitled = Untitled build
# The file of the build, in the header and in the colophon of the About tab: a click downloads it.
build-download = Download .build
# The box that opens under the header at each download: its title, in capitals by its style, and
# its name for a screen reader. The folders and the sentence under them: game-folder-….
download-box-title = Where the game reads it
download-box-label = Where the game reads the file

## A size in bytes, of the file of a build or of an id too long, in kilobytes from 1,024 bytes.
## $bytes (Number), $kilobytes (Number).

byte-count = { $bytes } bytes
kilobyte-count = { $kilobytes } KB

## The tabs of the page of a build.

tab-overview = Overview
tab-skills = Skills
tab-tree = Tree
tab-inventory = Inventory
tab-about = About

## The passive tree.

# What a screen reader says in place of the drawing of the tree.
tree-label = Passive tree
# What a screen reader says of the buttons of the zoom, at the right of the bar under the tree.
tree-zoom-out = Zoom out
tree-zoom-in = Zoom in
tree-fit = Fit the build
# The field of the search over the top left of the tree: its words before a text is typed, and
# what a screen reader says of it and of its cross, which empties it.
tree-search-placeholder = Search passives
tree-search-label = Search the passives of the tree
tree-search-clear = Clear the search
# Beside the text typed: how many passives found the build takes, now or later, and how many the
# tree draws, both Numbers; « None » for none in the build.
tree-search-count = { $inTheBuild ->
        [0] None
       *[other] { $inTheBuild }
    } in the build · { $inTheTree } in the tree
# Beside the text typed, in italics, when no passive of the tree holds it.
tree-search-none = None found
# In the middle of the bar under the tree: the points the build has spent at the level, those of
# the passives shared by both weapon sets, of set I, of set II, then those of the ascendancy out of
# those a character can spend (more for a file that takes more). Every value a Number.
tree-points-spent = { $shared } { $shared ->
        [one] point
       *[other] points
    } · I { $firstSet } · II { $secondSet } · Ascendancy { $ascendancy }/{ $ascendancyPoints }

# At the right of the bar under the tree, before the zoom: opens the panel of the stats of the
# passives, and closes it.
passive-stats-button = Stats
# The title of the panel, and what a screen reader says of its cross.
passive-stats-title = Passive stats
passive-stats-close = Close the stats
# Under the title, in the weak grey, after one another with a « · » (cards-separator): the level
# added up, the weapon set in its colour, then what the sum leaves out. $level (Number), $set
# (Number): 1 or 2.
passive-stats-level = At { $level }
passive-stats-set = { $set ->
    [1] set I
   *[other] set II
}
passive-stats-scope = passives only, no jewels nor gear
# In italics in place of the lines, when the build has taken no passive at the level, or none with
# a stat. $level (Number).
passive-stats-no-passive = No passive taken at { $level }
passive-stats-no-stats = No stats on the passives taken at { $level }

## Why a file is refused, written after its name, which the page shows in the colour of the text
## and the reason in the red; without a period at its end (the owner, 2026-11-23).

# $bytes (Number), $limit (Number): the size of the file and the largest the core reads.
refused-too-large = is { $bytes } bytes, larger than { $limit }
# $entryCount (Number), $limit (Number): the entries of the build (its passives, skills, supports
# and slots) and the most the core reads.
refused-too-many-entries = has { $entryCount } entries, more than { $limit }
# Bytes that aren't text (UTF-8), such as an image.
refused-not-text = isn't a text file
# $line (Number): from 1.
refused-not-json = isn't valid JSON at line { $line }
refused-not-a-build = isn't a build: an object with a name
# $field (String): the place of the value in the build, such as skills[2].support_skills[0].id.
refused-wrong-value = has a value of the wrong type at { $field }
# $field (String): the place of the field in the build, such as passives[0].id.
refused-missing-field = misses the field { $field }
# A folder dropped, or a file removed or locked since it was chosen.
refused-unreadable = couldn't be read by the browser
# $count (Number): the files refused that aren't listed, from 2.
refused-more = and { $count } more

## The drop zone of the first visit, when no file of a drop opens: what went wrong, over the
## files refused and their reasons.

# One file, which isn't text.
refused-title-not-a-build-file = That isn't a .build file
# One file, for any other reason.
refused-title-cannot-read-build = That build can't be read
refused-title-cannot-read-files = These files can't be read

core-load-failed = The core of Pathweaver could not load.

## The notices, between the band of the site and the band of the open builds.

# The close button of a notice.
notice-close = Close

## The box of What's next: a card for each update to come, its version, its name, a line, then
## what it brings, a line each.

# The close button of the box.
next-close = Close
# Small, in capitals, over the name of an update. $version (Number): the version, such as 2.
next-version = Version { $version }
next-editor-name = The Editor Update
next-editor-line = Plan your own build
next-editor-tree = Passives allocated on the tree
next-editor-gems = Gems and their supports chosen
next-editor-hints = Your hints, level by level
next-editor-export = Exported as a .build for the game
next-community-name = The Community Update
next-community-line = Share it with every exile
next-community-publish = Your builds published
next-community-links = Short links, for a chat
next-community-search = Votes and search, by ascendancy
next-community-versions = The versions of a build
next-community-french = In French too

## The level band: the level of the character the build is shown at, and where it changes.

# Over the number of the level, in small capitals; the name of its slider for a screen reader.
level = Level
# ◀ and ▶, for a screen reader: the marker they go to, or past the first or the last marker, the
# lowest or the highest level of the build. $level (Number).
level-previous-marker = Previous marker, level { $level }
level-next-marker = Next marker, level { $level }
level-lowest = Lowest level, level { $level }
level-highest = Highest level, level { $level }
# ◀ at the lowest level of the build, ▶ at the highest, for a screen reader: they go nowhere.
level-at-lowest = Already at the lowest level
level-at-highest = Already at the highest level
# Under ◀ or ▶ when it goes nowhere: at that end of the levels of the build, or in a snapshot.
level-no-step = –
# Between ◀ and ▶: how many things change at the level shown. $count (Number).
level-changes = { $count ->
    [one] { $count } change
   *[other] { $count } changes
}
# The same past 9,999 changes, in thousands, rounded, so that its words fit their block: « 140k changes ».
# $thousands (Number).
level-changes-thousands = { $thousands }k changes
# On hover of a marker of the track. $level (Number), $count (Number).
level-marker = Level { $level }: { $count ->
    [one] { $count } change
   *[other] { $count } changes
}
# Over the track of a build that is the same at every level.
level-snapshot = A snapshot: the same at every level

## « New at N », at the top of the right column of the Overview: the lines of the window of
## « N changes » without their category, six at most, then « and N more changes » (changes-more),
## which opens the window.

# Its title, in the accent. $level (Number).
new-at-title = New at { $level }
# Its title at a level where nothing changes, in the weak grey. $level (Number).
new-at-nothing = Nothing new at { $level }

# Under the last skill the right column has room for, a link to the Skills tab, which lists
# them all. $count (Number): the skills folded, from 1.
more-skills-folded = { $count ->
    [one] and { $count } more skill
   *[other] and { $count } more skills
}

## The inventory: the drawer at the bottom of the right column of the Overview, under its title
## « Inventory » (tab-inventory), and the Inventory tab.

# The name of the switch of the weapon set, for the screen readers.
weapon-set = Weapon set
# A half of the switch of the weapon set. $set (Number): 1 or 2.
weapon-set-name = { $set ->
    [1] Set I
   *[other] Set II
}
# In the weak grey under the title, for a file whose hints name no gear.
inventory-no-gear = The file names no gear
# In the list of the slots the drawing has no place for, under it: the name of a hint without text,
# and, after the name of a unique the game data don't know, in the yellow of its sticky note
# « ? », written in capitals.
inventory-hint-without-text = A hint without text
inventory-unknown = Unknown
# The tooltip of a slot of the drawing without a hint. $slotName (String): its name (slot-name).
inventory-empty-slot = { $slotName }: nothing
# The name a screen reader says of a slot of the drawing of the Inventory tab, a button that shows
# its hint in the box: the item its hint names, then its slot in words (« Ring · left »).
inventory-slot-choice = { $item }, { $slot }
# After the name of a ring or a flask, and a « · » (cards-separator), which of them: the ring
# on the left (Ring1) or on the right (Ring2), the flask of life (its cell 0) or of mana (cell 1).
inventory-ring-left = left
inventory-ring-right = right
inventory-flask-life = life
inventory-flask-mana = mana
# The tooltip of the grey sticky note of a text of its author in a box too small for its words, in
# the Inventory tab, where no card opens on hover.
inventory-free-text-note = A text of the author, not an item of the game
# The title of the hints that come after the level, under the drawing of the Inventory tab, a tile
# each; nothing at all when none comes.
inventory-upcoming = Upcoming

## The card of a hinted slot on hover, in the drawer of the Overview.

# The subtitle of a unique, before its base. $kind (String): its item class in lower case
# (« gloves »).
slot-card-unique-kind = Unique { $kind }
# In the body, in the weak grey, for a unique Path of Building doesn't have yet.
slot-card-stats-missing = Its stats are not in the data yet
# Over the options of a unique of choices, in the weak grey, its options in chips under it. The
# game rolls them; no « Choose ». $chosen (Number): how many are taken; $options (Number): how
# many there are.
slot-card-choice = { $chosen ->
    [1] One of these { $options }
   *[other] { $chosen } of these { $options }
}

## The Skills tab: a card per skill at the level, its supports written out.

# On the top edge of the card of a skill new at the level, and at the right of the line of a
# support or of a triggered skill new at the level; written in capitals.
skills-new = New

## The cards on hover: of a gem, of a note of the author, of a passive (that of a slot above).

# The title of the note of the author in a card, after the mark of a note, in the weak grey.
cards-from-the-author = From the author
# Between two tags of a gem in the subtitle of its card, between what carries a note and its
# place in the title of its card (« Spark · Efficiency II »), and in the card of a passive
# (« Ascendancy · Notable », « Taken at level 70 · set I »).
cards-separator = {" · "}
# Under the notes of the author in the card of a gem set with more than a hundred different
# notes, in the weak grey: those that aren't shown. $count (Number), from 1.
cards-more-notes = { $count ->
    [one] and { $count } more note
   *[other] and { $count } more notes
}
# What a screen reader says of the mark of a note of the author, a speech bubble, whose card
# shows the note on hover.
cards-note-mark = A note of the author
# The subtitle of the card of a gem the game data don't know, the kind its place in the file
# gives it.
cards-skill-gem = Skill gem
cards-support-gem = Support gem
# The levels of a gem in its card, the word « level » written out. $level (Number): the level
# shown, where it comes; $first (Number), $last (Number): its first and last levels.
cards-new-at-level = New at level { $level }
cards-new-at-level-until = New at level { $level }, until { $last }
cards-from-level = From level { $first }
cards-from-level-to = From level { $first } to { $last }
cards-from-the-start = From the start
cards-from-the-start-until = From the start, until { $last }

# The subtitle of the card of a passive on hover: its kind, after « Ascendancy » for a passive of
# the ascendancy at the centre of the tree (« Ascendancy · Notable »). $kind (String): the kind of
# the passive.
tree-card-kind = { $kind ->
    [small] Passive
    [attribute] Attribute
    [notable] Notable
    [keystone] Keystone
    [jewelSocket] Jewel socket
    [classStart] Class start
   *[ascendancyStart] Start
}
tree-card-of-the-ascendancy = Ascendancy
# In the card of a passive, under its stats: its state at the level shown, the word « level »
# written out, then after « · » the weapon set it is taken in when it is of one alone.
# $level (Number): the level it is taken at, or next taken at.
tree-card-taken = Taken at level { $level }
tree-card-taken-later = Taken later, at level { $level }
tree-card-not-taken = Not taken
tree-card-first-set = set I
tree-card-second-set = set II

## The window of « N changes »: what changes at the level shown, a line a change.

# Its title, in small capitals. $count (Number), $level (Number).
changes-title = { $count ->
    [one] { $count } change
   *[other] { $count } changes
} at { $level }
# Under the lines of a level that changes more than the window draws (200), in the weak grey.
# $count (Number): the changes not drawn.
changes-more = { $count ->
    [one] and { $count } more change
   *[other] and { $count } more changes
}
# The category of a line, in small capitals, written on every line.
changes-skill = Skill
changes-support = Support
changes-passive = Passive
changes-gear = Gear
changes-note = Note
# A group of passives, taken or given back. $count (Number).
changes-passives = { $count ->
    [one] { $count } passive
   *[other] { $count } passives
}
# After the passives taken in one weapon set, or the own passives of an ascendancy whatever their
# set; nothing after those of both sets.
changes-of-set-i = of set I
changes-of-set-ii = of set II
changes-of-the-ascendancy = of the ascendancy
# Small and grey after the name of a unique item.
changes-unique = unique
# The name of a hint that names no item.
changes-a-hint = a hint
# At the right of a line, in grey: what the change hangs on. $count (Number), $skill (String),
# $slot (String), $item (String).
changes-with-supports = { $count ->
    [one] with { $count } support
   *[other] with { $count } supports
}
changes-on-skill = on { $skill }
changes-off-skill = off { $skill }
changes-given-back = given back
changes-for-item = { $slot } · for { $item }
changes-new-text = { $slot } · new text
changes-new-note-on-skill = on { $skill } · new note
changes-new-note = new note

# The name of a slot of the inventory, from its id in the file; an id the page doesn't know as it
# is. $slot (String).
slot-name = { $slot ->
    [Weapon1] Weapon
    [Weapon2] Weapon
    [Offhand1] Offhand
    [Offhand2] Offhand
    [Helm1] Helmet
    [BodyArmour1] Body
    [Gloves1] Gloves
    [Boots1] Boots
    [Belt1] Belt
    [Amulet1] Amulet
    [Ring1] Ring
    [Ring2] Ring
    [Flask1] Flask
    [Flask2] Flask
    [Charm1] Charm
    [Trinket1] Trinket
   *[other] { $slot }
}

## The About tab: what the file says of the build besides its levels.

# In the weak grey, in place of the description of a file that has none.
about-no-description = The author wrote no description.
# Under the description, small and grey: where the game reads the builds. $link (String):
# about-where-builds-link, a link to the question of the FAQ that gives the folders.
about-where-builds = The game reads the builds of its Build Planner in a folder of its own: { $link } says where.
about-where-builds-link = the FAQ

# The colophon, at the left of the About tab: the facts of the build, each under its title.
about-levels = Levels
about-entries = Entries
about-guide = Guide
# $lowest (Number), $highest (Number): the levels its entries cover, the highest included.
about-level-range = { $lowest }–{ $highest }
# The levels of a build that is the same at every level.
about-snapshot = a snapshot
# Its entries, each thing once over every level. $count (Number).
about-passives = { $count ->
    [one] { $count } passive
   *[other] { $count } passives
}
about-skills = { $count ->
    [one] { $count } skill
   *[other] { $count } skills
}
about-supports = { $count ->
    [one] { $count } support
   *[other] { $count } supports
}
about-items = { $count ->
    [one] { $count } item
   *[other] { $count } items
}
# Small and grey under the guide, when the file names none and its description does.
about-guide-from-description = from the description
# In the weak grey, in place of the guide of a build that names none.
about-no-guide = none


## The warnings of a build, in its About tab: what Pathweaver can't read in its file, by part.

# Their title, in the yellow of the sticky note. $count (Number).
warnings-title = { $count ->
    [one] { $count } warning
   *[other] { $count } warnings
}
# Under the title, when an id is unknown. $version (String): the version of the game data, such as 0.5.5.
warnings-intro-unknown-ids = Not in the game data of { $version }: a file made for another version of the game is the usual cause. The rest of the build shows as usual.
# The same when other lines say their reason.
warnings-intro-unknown-ids-and-reasons = The ids without a reason aren't in the game data of { $version }: a file made for another version of the game is the usual cause. The rest of the build shows as usual.
# Without an unknown id.
warnings-intro-reasons-only = The rest of the build shows as usual.
# In place of the others when the game data couldn't load.
warnings-intro-game-data-failed = The game data couldn't load: the ids they don't know aren't listed.
# The tooltip of the sticky note « ? » of an unknown id, and the body of its card on hover.
# $version (String).
warnings-not-in-game-data = Not in the game data of { $version }
# The title of each part, in small capitals. $count (Number): its warnings.
warnings-part-ascendancy = Ascendancy · { $count }
warnings-part-passives = Passives · { $count }
warnings-part-gems = Gems · { $count }
warnings-part-uniques = Uniques · { $count }
warnings-part-slots = Slots · { $count }
warnings-part-levels = Levels · { $count }
warnings-part-changes = Changes · { $count }
warnings-part-ignored = Ignored · { $count }
# After the name of a line, in the weak grey: what carries it. $skill (String), $slot (String):
# an id of the file or the name of a gem; $first (Number), $last (Number): levels, the last
# included; $ascendancy (String): the name of the ascendancy a passive is offered to, as the game
# names it.
warnings-of-ascendancy = of the { $ascendancy }
warnings-on-skill = on { $skill }
warnings-on-skill-at = on { $skill } at { $first }–{ $last }
warnings-on-slot = on { $slot }
# At the right of a line, in the weak grey: its levels, the last included.
warnings-level-range = { $first }–{ $last }
# The name of a level of more than 1,000 changes, and its count at the right. $level (Number), $count (Number).
warnings-crowded-level-name = Level { $level }
warnings-change-count = { $count ->
    [one] { $count } change
   *[other] { $count } changes
}
# What an entry ignored is, after the start of its id. $count (Number): the supports ignored with a skill.
warnings-ignored-passive = a passive
warnings-ignored-skill = { $count ->
    [0] a skill
    [one] a skill, { $count } support
   *[other] a skill, { $count } supports
}
warnings-ignored-support-on = a support on { $skill }
warnings-ignored-slot = a slot
warnings-ignored-unique-on = a unique on { $slot }
# The reason of a line, at its end, in the weak grey, and what follows from it in its tooltip.
warnings-reason-unreadable = unreadable
warnings-consequence-unreadable = Applies at no level: its levels can't be read.
warnings-reason-outside-its-skill = outside its skill
warnings-consequence-outside-its-skill = Applies at no level: its levels never meet those of its skill.
warnings-reason-crowded-level = over 1,000
warnings-consequence-crowded-level = No player changes this much at one level: the file may be broken. The window of the level lists its first 200 changes.
warnings-reason-id-too-long = id too long
warnings-consequence-id-too-long = An id of more than 200 bytes, which nothing in the game has: Pathweaver ignores its entry. The file downloaded keeps it.
warnings-reason-other-ascendancy = other ascendancy
warnings-consequence-other-ascendancy = Not offered to the ascendancy of the build: the tree doesn't draw it, nor count it in the points spent. The window of « N changes » still lists it.

## An author's text: a description or a note, with the markup of the game.

# In the weak grey, a space after the last piece of a text the core cut (1,000 pieces kept).
author-text-cut = …
