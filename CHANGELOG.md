# Changelog

All notable changes are listed here. Format: [Keep a Changelog](https://keepachangelog.com/), versioning: [SemVer](https://semver.org/).

## [Unreleased]

## [1.17.6] - 2027-01-01

### Fixed
- A typed text note is kept when Done is tapped, or the score is closed, while its box is still open. It used to be lost without a word.

## [1.17.5] - 2026-12-31

### Fixed
- Days in a row on the Practice Dashboard keeps yesterday's run until today reaches a minute. A short session early in the day used to show 0 days.
- The Dashboard's days are the device's own calendar days. Practice late in the evening or just after midnight could land on the wrong day away from UTC.

## [1.17.4] - 2026-12-30

### Fixed
- Opening the Metronome panel while a practice spot's click is running keeps the spot's tempo. It used to switch the click to the score's tempo.
- A practice spot's Metronome button reads Stop metronome while the click runs, and a second tap stops it.

## [1.17.3] - 2026-12-29

### Fixed
- A tool panel that was closed after being dragged down to the bottom edge shows whole when opened again from the menu, not only its title bar. 1.17.2 covered this only for a panel that was still open.

## [1.17.2] - 2026-12-29

### Fixed
- The metronome's beat strip lights on the first beat too. Before, when you pressed Start with a score open, the reader was still fitting its pages inside the strip as beat 1 arrived, so the first light could come late or not at all. Beat 1 now waits until the pages are fitted, the pages either side are drawn for page turns, the pen tools have loaded, the controls have tucked away if they were about to, and the audio clock is running. On a large score that takes up to a second.
- Opening a tool panel again from the menu shows the whole panel, even if it was dragged down so only its title bar showed.

## [1.17.1] - 2026-12-29

### Fixed
- A tool panel such as the metronome no longer stays mostly off screen after turning an iPad from landscape to portrait or making the window narrower: open panels move back into view, and opening one again from the menu brings it into view too.

## [1.17.0] - 2026-12-29

### Added
- Line up the light, under Hear / See / Both in the metronome: moves the beat strip earlier or later against the click, in 10 or 50 ms steps, up to 400 ms either way. A browser can't always tell how long a speaker or Bluetooth headphones take to play a sound, so the strip can land a little before or after the click on some devices. The shift is kept on this device only, starts at 0, and Reset returns it to 0.

## [1.16.4] - 2026-12-28

### Fixed
- Recent listed only scores. A bookmark opened (such as one piece in a big book) now appears under its own name with its score's name below, and opens at its pages; a setlist played appears as the setlist, once, rather than as each piece it plays through. Home's Recently Opened, the empty Search page, and the reader's Library menu and Jump To list them too. Deleted bookmarks and setlists are left out, and existing Recent lists keep working.

## [1.16.3] - 2026-12-28

### Fixed
- In a setlist, a placeholder between pieces, such as an interval, was announced only after the turn, as "Next: Interval" over the following piece, so it read as if it came after that piece. The end-of-score message now names it before the turn ("Next: Interval, then Cello Suite No. 1"), and the piece opens with "After Interval: 4/4 · Cello Suite No. 1".

## [1.16.2] - 2026-12-27

### Fixed
- The sample score "O nata lux de lumine" was labelled F major, but its edition is printed with two flats and opens on a G minor chord. It is labelled G minor now. A sample library made earlier keeps its old label, which can be edited in the score's details.

## [1.16.1] - 2026-12-26

### Fixed
- The visual metronome strip could cover the edge of the music, such as the final barlines or bar numbers, on cropped pages at phone size. While the strip shows, pages now fit inside it. They are laid out once when the metronome starts and stops, never on a beat.
- In Autoturn, a number typed in the bars field filled in the beats on screen but wasn't saved, so pages never turned. It is saved now, and reopening shows the bars again.

## [1.16.0] - 2026-12-26

### Changed
- The visual metronome (See or Both) is now a steady black strip around the page that lights on each beat, amber on beat 1, and goes away when the metronome stops. It switches straight on and off with no growing or fading, keeps one width so the page never moves, sits under the reader's bars and never takes a tap. Each frame it is worked out from the audio clock, allowing for the speakers' delay where the browser reports it, so it doesn't drift and lands within half a screen frame of the beat. Silent beats and silent bars stay dark. The metronome says what See does in plain words.

## [1.15.6] - 2026-12-25

### Fixed
- Opening Standlight offline on a connection that doesn't answer (such as Wi-Fi with no internet, or a weak signal) could sit on "Loading your library…" for 20 seconds or more, because each of the app's files waited for the network first. The app's files now come from the offline copy straight away, so it opens in about a second. New versions still arrive when online, as before.

## [1.15.5] - 2026-12-24

### Fixed
- In a folder with subfolders, the scores list had one button named after the other choice ("Include subfolders" or "Only this folder"), so it didn't show which was on. It is now a two-part switch, "This folder (N)" and "With subfolders (N)", with the current one marked.
- Opening the Tuner while it was already open asked for the microphone again and left the first microphone stream running. It now brings the open Tuner forward.

## [1.15.4] - 2026-12-23

### Fixed
- Backup & Restore › Sync between your devices said a restore point is saved before every sync, which isn't so for an empty library. It now says this happens when the library has scores.
- Import: a broken file's failure line used the PDF reader's own wording, such as "The PDF file is empty, i.e. its size is zero bytes". It now says "the file is empty (0 bytes)", "not a readable PDF" or "password-protected".
- Import and other progress sheets: when some items failed, the finished bar looked the same as a clean run. It now turns amber, with the failures listed in red below.

## [1.15.3] - 2026-12-23

### Fixed
- On an upright iPad the reader's top bar says Annotate, Practice and Display in words, instead of three unlabelled icons. On phones the icons stay, for room.
- Backup & Restore showed about 10 MB of storage used even after Erase everything, because the browser's figure counts the app's own offline copy. The stat now reads Score files and counts only the library's files, so an empty library shows 0 B.
- Restore From Backup into an empty library: Sync and Merge said a restore point is saved first, but with nothing in the library none is made. That line now shows only when the library has scores.

## [1.15.2] - 2026-12-22

### Fixed
- Tapping the search field sometimes brought up no keyboard on iPad and iPhone, or only the small bar of shortcuts. Opening Search swapped the tapped field for a new one, and iOS shows the keyboard only for the field you tap. Search now types into the field you tapped.
- Practice Dashboard › Report: where the browser has no Share sheet, the button reads Copy instead of Share…, since it copies the report.

## [1.15.1] - 2026-12-22

### Fixed
- After a restore, import, backup or export finishes, its result ("Restored 7 scores, 1 setlist") stays on screen for a moment. Before, the progress sheet closed after under a second, so the result could be missed.
- Scores from a shared Google Drive, Dropbox or OneDrive folder get tidy titles, the same as files you import yourself: underscores become spaces. IMSLP's catalogue numbers at the start of a file name (IMSLP286925-PMLP07929-…) are dropped, for hubs and for your own imports.
- Play All is offered only inside a folder. At the top level of Files it's gone, so a score opened from there stops at its end, as in All Scores, search and the category pages. Inside a folder, Play All still moves on to the next score after a second turn past the end. Setlists are unchanged.

## [1.15.0] - 2026-12-22

### Added
- Send Folder (folder menu): a folder's scores, with subfolders, markings and bookmarks, as one .standlight file for AirDrop, Messages or Mail. Opening it in Standlight adds a copy to that library (Add to Library, without the Sync or Replace choice of a whole backup). Unlike a hub, later changes don't follow.
- Importing a single score opens it straight away. Importing several shows the summary with a button that opens the first.
- Pen markings from forScore come over: each page's markings in a forScore backup or archive appear over the matching page in a "forScore markings" layer, which Annotate › Layers can show, hide or delete. They are a picture of the markings, not separate strokes.

### Fixed
- The + beside Shared Hubs in the sidebar is named "Join a Shared Hub" (was "Add hub"), the same words as the Hubs page.
- Plainer words on four everyday screens. Storage says "Not protected yet" instead of "Not persistent". Trim margins says the file itself isn't changed, instead of "Non-destructive". Switch from forScore lists titles, composers and tags instead of "metadata". Make Folder From This says it makes no copies, instead of "aliases".
- Saved settings that got damaged (a bad write, or storage edited by hand) no longer break things. Before, a damaged metronome or drone setting stopped the audio tools from loading, and a damaged list of open sidebar folders stopped the app itself from starting. Now each falls back to its defaults. The same goes for tool panel positions, recent web links and a pending cloud sign-in.
- The Import sheet is shorter. In view: Files, Switch from forScore, Scan With Camera and Find Music, with shorter descriptions. A Whole Folder, Compressed Folder, Google Drive, From a Link, Blank Manuscript, Sample Music and the two import options are one tap away under More Ways.
- The pen toolbar is shorter. Up front: your presets, Pen, Highlighter, Eraser, Text, Stamps, colour and size, Undo and Redo. Whiteout, Select, Shapes, Ruler and Layers now lead the More menu; whichever one is in use also shows in the bar, so you can see what's selected.
- The reader's top bar is quieter. The separate Metronome button is gone; it's still the first item under Practice, and still on the M key. On wide screens, Annotate, Practice (was "Audio tools") and Display show a word beside their icons. In a setlist, the position chip reads "2 of 7", and VoiceOver hears "Piece 2 of 7 in” plus the setlist name. The first time the controls tuck away, one line says to tap the middle of the page to show them again. It shows once per device.
- Home has one main action. An empty library shows a single Import Music button, with Switch from forScore, Add Sample Music and Take the Tour as small links under it. The Tools row on Home holds the practice tools only (Metronome, Tuner, Drone, Piano, Recorder, Random Spot). Scan, Blank Manuscript and Sample Music are in the Import sheet.
- The sidebar is shorter. Composers, Genres, Tags, Keys and Status sit under one fold, which opens by itself when one of them is the page you're on. Import moved into a "Get Music" section beside Find Music, Web and Google Drive. "Pin as Hub" is now "Pin to Sidebar", so it isn't confused with Shared Hubs. With no hubs yet, the sidebar shows "Join a Shared Hub".
- Settings is shorter: the settings most people use stay in view, and the rest sits in one closed Advanced section at the bottom. That covers the double-turn guard, Stage Lock, face gestures, MIDI, the Pencil log, pen and stamp resets, the web download helper, the Google Drive, Dropbox and OneDrive keys, and repair, erase and reset. Find a setting still finds everything and opens Advanced when the match is there.
- Sharing a folder is one guided flow. Folder › Share Folder… asks one question: keep them updated (a hub) or send a one-time copy. The hub step is one screen: the name starts as the folder’s, markings is a switch, and the message is optional and tucked away. Publish to Google Drive is always shown; without Drive set up it says what’s missing, with a button to the setup. The .zip for other websites is under Advanced. After publishing: one Copy Link button and a line on what the other person does. If Google refuses link sharing (school and work accounts often do), it says so in plain words. Joining: “Join with a Link”, “Paste the link you were sent”, and “Added 12 scores to <hub>”; a Drive folder that isn’t shared by link is explained.
- Restoring a backup with one setlist (or one score) says “1 setlist” rather than “1 setlists”.
- Restore From Backup: a file that isn’t a backup (a PDF picked by mistake) is said to be so straight away; it used to offer Sync, Merge or Replace (with an erase warning) and only then say “Not a Standlight backup”.
- Backup › Restore From Backup: the file picker lets you choose .standlight backups on a computer or Android (it listed only .freescore and .zip files, so today’s backups were greyed out; iPad already showed every file).
- Takes and Practice Spot takes: a take stopped within half a second says it wasn’t kept (it disappeared without a message).
- Takes and Practice Spot takes: when recording can’t start, the message says why (no microphone, access not allowed, or the error), in the tuner’s words; it said permission was needed every time.
- Takes: after deleting an earlier take, the next take gets a new number instead of repeating the name of one that’s still there (deleting take 1 of 2 made the next one another “take 2”).
- Takes: the “What are you recording?” list shows each section’s pages in the score’s printed page numbers, as the Bookmarks menu does (it used PDF page numbers).
- Recently Deleted › Restore now says where the score went back to ("… is back in Brass / Trumpet") and offers Show to open that folder. Before, it said only "Restored".
- Turning again at the end of a score no longer stacks another "End of score" message under the last one. The message updates in place, and so does a setlist's "The next turn opens …". Tapping any message closes it.
- Turning past the last page now stays in the score wherever it was opened from. Only a setlist or Play All moves on to the next piece (after a second turn). Before, a score reopened when the app started, from a place saved by an earlier version, still went on to an unrelated score. The N and P (next and previous piece) keys work only in setlists and Play All too, and so does Performance mode.
- Folder › Rename / Move: a path inside the folder itself (like Demo/Etudes/Inner for Demo/Etudes) is now pointed out in the dialog. Before, nothing moved, but an empty folder opened at that path, so the scores looked gone. A path that is only slashes is pointed out too.
- Importing a table of contents (CSV) into Bookmarks no longer saves rows with pages the score doesn't have, or with the last page before the first. A message now says how many bookmarks were added and how many rows were left out. Before, nothing was said.
- Bookmark editor: a page past the end of the score, or a last page before the first, is now pointed out in the dialog. Before, it was quietly changed (pages 10 to 4 on a 6-page score saved as page 6 only).
- Score Info: a printed first page of 0 is kept (it was saved as 1), and a decimal rounds to a whole page number instead of numbering pages 2.5, 3.5, …
- New Setlist no longer accepts a name that is only slashes (like "/"), which saved a setlist with no title. After that the Setlists page wouldn't open. The dialog now says there's no name in it, and the Setlists page opens even if such a setlist was saved before.
- On a score whose printed numbering doesn't start at 1, the reader's Bookmarks menu (table of contents entries) and Manage Bookmarks now show printed page numbers, like the bookmark entries and Go to (they showed PDF page numbers).
- Go to in the reader shows the score's printed page range (Page 5 – 20 when numbering starts at 5, was Page 1 – 20). A page outside that range, or a name that matches no page, letter or bookmark, is now said in the dialog, with the text kept. It used to land on the first or last page, or close with 'No such bookmark'.
- Score Info's Duration reads 3:30, 1:02:30, 3 (minutes), 3.5, 3 min and 3m 30s. Text it can't read (it used to save as no duration, or as a broken value) is pointed out under the box, and the saved duration stays as it was.
- Deleting a score from a shared hub no longer says it comes back at the next sync: syncing leaves it in Recently Deleted, and the dialog now says so (it is added again only after a permanent delete).
- The empty search page's Recent list no longer shows scores that are in Recently Deleted.
- Search results listed folders by name only, so several folders called “Etudes” looked the same. Each folder found now shows the folders it is in, such as “in Brass / Trumpet”.
- Joining a public Google Drive hub works with no setup: the app has its own Google API key, restricted to this site and to the Drive API. Requests made with an API key now send this site’s address (its origin only), which a website-restricted key needs; before, the page’s no-referrer policy meant Google refused them.
- A hub whose automatic check failed showed the result of its last successful check again at every launch, as if it were new; a change found at launch was also reported twice. A change is now reported once, and a failed check only on the hub’s page.
- A Pencil stroke put down soon after the last one on iPad: a Pencil touch on the music is no longer handed to iPadOS handwriting (Scribble), which could cancel it. Settings › Annotation › Pencil log notes the touches the browser reports, to copy or share when strokes still go missing, and Settings › About shows the build number.
- Search finds names without their dots, apostrophes and hyphens: “js bach” finds J.S. Bach, “jb arban” finds J.-B. Arban and “dont” finds Don’t. Before, “js bach” found nothing.
- A zip inside an imported zip is listed in the import log as left out because a zip inside a zip isn’t opened, instead of as an unsupported type.
- A hub sync that can't reach its link now says so in plain words (the site didn't answer or doesn't let other sites read its files, or the device is offline) instead of the browser's 'Failed to fetch', and the progress bar stays where it stopped and turns red instead of filling up. Failed backups, restores and Google Drive syncs show the same red bar.
- Reopening Standlight on a folder, setlist or hub that no longer exists (deleted, or the storage was cleared) now opens Home instead of an empty page.
- Turning past the last page no longer jumps into another score by accident. A score opened from the library, a folder or Home stays at its last page (the edge flashes and it says End of score). In a setlist or Play All, the first turn past the end says which piece the next turn opens, and only a second turn opens it; the same going back past the first page. A related part opened from a Play All list keeps its place in the list instead of going back to the first item.
- Add Sample Music no longer switches to the Demo folder at the end if you tapped or pressed a key while it was adding the music, so a tap on Home in that moment opens what you tapped instead of what the Demo folder shows there. The toast still says where the music went.
- When Standlight’s storage was deleted while it was open (website data cleared in Settings, or another tab deleting it), the reader went blank and the library emptied with no explanation. A banner now says the storage was deleted, that nothing new can be saved until Standlight reloads, and has a Reload button.
- An import cut short by closing or reloading Standlight left no trace: the library just had the files that got in. The next launch now says the last import stopped after N of M files and that what it imported before that is in the library.
- With microphone access turned down, the tuner said only that access was needed and the recorder that permission was needed. Both now say access was not allowed and that the browser’s settings for this site control it, and say so separately when there is no microphone.
- With no music yet, Home showed Import, Sample Music and Demo Tour twice: in the welcome card and again in the Tools row under it. The Tools row now leaves those three out until there is music.
- Subscribing to a hub: an empty box or a link that isn’t a folder link used to close the dialog and lose what was typed. The dialog now stays open with the text kept and the reason under it, and its button says Subscribe.
- In a setlist, tapping a piece listed after a deleted score opened the piece after it. Rows for a deleted score or bookmark now say it is in Recently Deleted (or deleted permanently) and skipped when playing, tapping one opens Recently Deleted, and the header counts them apart ("4 items to play · 2 deleted") instead of a number that matched neither.
- Joining a Google Drive hub with no API key and no Google sign-in set up says that a Google API key is needed and where it goes, instead of a general "Google Drive isn’t set up yet". The app can carry a built-in key (restricted to this site and to reading public Drive folders) so that members can join with no setup; a key in Settings is used instead of it.
- Importing a zip or a folder no longer turns a README, LICENSE or similar text file into a score (a hub package has a README.txt). A text file picked on its own is still imported.
- Sharing a hub to Google Drive again moves the PDFs of scores taken out of the folder to the Drive trash, so they leave members' libraries at their next sync; before, members kept getting them.
- The Add to Home Screen tip stays on Home in Safari on iPad and iPhone until Standlight runs from the Home Screen, instead of a pop-up that disappeared after a few seconds and, once dismissed, never came back. Not now hides it until Standlight is next opened.
- Pressing Return in New Folder (and other name boxes, the password box and the practice-spot dialog) made the folder, then opened an empty New Folder dialog again: the key press also reached the button that opened it.
- A Pencil stroke put down right after the one that opened the pen tools could draw nothing (and the first stroke could be lost too): opening the tools redraws the page, and the stroke's moves and lift kept going to the replaced page. Both strokes are drawn now, and the ink shows while it is being drawn.
- Section titles in Settings, Backup & Restore and in sheets (Display Options, Find Duplicates, Import Music…) are headings for VoiceOver, so the headings rotor moves from one section to the next.
- In the smart setlist editor, VoiceOver names each rule's pop-ups and value ("Rule 1: what to check", "Rule 1: comparison", "Rule 1: value"), the Match and Sort by pop-ups, and each rule's remove button ("Remove rule 1").
- In the Practice Goal sheet, VoiceOver names each field (goal amount, what counts, how often, which music); before, it read only the number and the chosen options.
- The sidebar tells VoiceOver which page is open ("current page"), not only by its highlight, and is named "Library".
- While a sheet is open (Settings, Import, a confirmation…), VoiceOver and the Tab key stay in it; before, swiping could move into the library or the score behind it. Pop-up messages are still read out.
- VoiceOver skips the small score thumbnails beside a title (Home, Dashboard, setlists, pickers, duplicates), instead of announcing an unlabelled image; pages in Scan Pages are read as "Page 1", "Page 2"….
- Buttons that show only a sign have spoken names: the × that removes a chip (tags, folders, related scores, pedal keys) or a scanned page, or closes the "Jumped by link" banner (such as "Remove page 2", instead of "multiplication sign"), and the metronome and practice-spot − and + tempo buttons ("Slower by 1", "Faster by 5").
- Menus: VoiceOver treats the lines between groups as separators and reads a menu's title once, as its name.
- The library's Grid/List buttons, the setlist sort (A–Z, Recent, Fresh) and the metronome's Hear/See/Both and Left/Both/Right buttons tell VoiceOver which one is chosen, and each row has a name.
- Display Options: VoiceOver says which button in each row is chosen (Page fit, Tap zones, Animation…) and names each row; Stage Lock and the other on/off options are switches with a short name and the explanation as a hint.
- Settings: VoiceOver reads each option's short name, then its explanation as a hint, instead of the whole paragraph as the name; on/off options are announced as switches.
- Menu choices that can be on or off (such as Stage Lock, sort order or Performance Mode) tell VoiceOver whether they are checked, not only with the check mark.
- Short messages that pop up at the top (such as "Score not found" or "The pen tools did not open") are read out by VoiceOver. The import summary, which the progress sheet already reads out, is not read twice.
- If the pen tools fail to open when an Apple Pencil touches the page, a message now says so ("The pen tools did not open, so that stroke was not drawn"); before, the stroke disappeared with no sign.
- An Apple Pencil stroke made while the pen tools were still opening (a quick mark, then writing straight away) drew nothing. It now waits for the tools and is drawn.
- The pen tools load in the background after a score opens, so the first Apple Pencil stroke opens them without waiting for a load.
- A quick Apple Pencil stroke that opened the pen tools sometimes drew nothing (most often the first one after opening the app): the stroke could end before the pen tools had loaded. Its moves and lift are now recorded from the first touch.
- Import, backup, restore, export and sync progress is a labelled progress bar for screen readers, and the finish message (such as the import summary) is announced.
- forScore archives (Tools › Backup › + › Archive) said "no music found inside": newer forScore writes them as `<--4SBV03-->`, which wasn't recognised. Both versions are read now, record by record from the file (a 660 MB archive no longer has to fit in memory at once), with progress per PDF. The PDFs and pen layers inside sit under `{%DOCUMENTS_DIR%}/`, which is now dropped, so pen markings reach their scores. PDFs with identical contents under different names each become their own score, as in forScore. Importing the same archive again adds nothing: no second copies of PDFs, pen layers or setlists.
- Importing a zip: one whose own directory says it unpacks to more than 2 GB, or lists more than 20,000 files, is refused before unpacking ("could not unzip (it unpacks to N GB…)"), instead of running the iPad out of memory. A single file over 1 GB inside a zip is left out and named in the import log.
- Shared Hubs: a hub list file over 5 MB, or one that isn't valid JSON, is reported on the hub ("Standlight reads hub lists up to 5 MB", "isn't valid JSON") and changes nothing; at most 5000 items are taken from a list.
- Restoring a backup with Merge or Replace saves a restore point first (as Sync already did), so the library as it was can be brought back from Settings › Backups.
- Security: a Shared Hub listing with an item named `__proto__` could make later items overwrite an existing hub score; such names are now ignored, and hub setlists must have text titles and entries. The offline cache no longer stores a page's address with its query, so a Dropbox or OneDrive sign-in return (`?code=…`) is not kept on the device.
- Face gestures at a music stand: a face 60–90 cm away was often not found, because it is small in the front camera's wide view. The camera now runs at 640×480 and the face model looks at a square around the face seen last (or the middle of the frame while none is), so a distant face fills more of what it sees. The camera label adds "face small in the frame (far from the camera)" when the face is under about a tenth of the frame's width.
- Reader: a tap in the middle of the page sometimes didn't bring up the controls. The controls tucked themselves away 1.6 s after a score opened even if a tap had just shown them; a fingertip that moved more than 8 points during a tap didn't count as a tap; and a middle tap right after a page-turn tap was taken as a double tap. Now a tap cancels the tuck-away, a finger can move up to 18 points, a middle tap shows hidden controls at once, and only two middle taps make a double tap. The user guide describes the tap zones.
- Switch from forScore in one go: a forScore backup and the PDFs can be picked together, or one after the other in either order. A backup's details are kept and go to each matching PDF as it arrives, matched by file name or by title (so names Files changes, like "(1)", still match). An archive from forScore (Tools › Backup › + › Archive) brings its PDFs too. The import ends with a summary of what the backup held and applied, not "Imported 0". The forScore screen describes forScore's archive and backup and has a Choose a Folder button, and the import options say how to pick many files in the Files sheet.
- Face gestures, head turn: some turns were missed when the head settled a little to one side during a piece. The resting position now follows the head slowly while it is near the middle. Settings › Page Turning has a new Face gesture sensitivity choice: Standard (unchanged) or More sensitive, which needs a slightly smaller wink or turn. The hold, the pause between turns and the return to the middle are unchanged.
- Switch from forScore: forScore's own backups (Tools › Backup, automatic backups included) were reported as having no music. They hold the library details but no PDFs. Standlight now reads them: titles, tempos, bookmarks and setlists go to the matching scores already imported, and the import says what the backup holds and how many scores it matched. The forScore steps in the Import screen and user guide now match forScore's Backup menu.

## [1.14.0] - 2026-12-12

### Added
- A second historical scan in *Sample Music*: Arban's *First Studies* Nos. 1–14 from Carl Fischer's 1893 printing (plate 3654, scan from archive.org via IMSLP), in *Demo › Brass*, with a bookmark for each group of studies. The tour still uses the modern engraving of the same studies, so the two can be compared.

### Fixed
- Face gestures: winks on a real face often did nothing, because a wink also squints the other eye and the detector required that eye to stay almost fully open. A wink now counts when one eye closes clearly and stays well below the other; a blink still does nothing.
- *Try face gestures* now shows a mirrored camera preview, a live meter for each eye (or the head turn) with the line a gesture has to pass, and a description of each gesture. Frames are still never stored or sent.
- With a score open, the page title still read "Standlight" and the reader had no name for VoiceOver. The title is now the score's ("Sonata in G – Standlight") while it's open, and the reader is VoiceOver's named main area.
- The page overview (*All pages*, key O) couldn't be used with VoiceOver or the keyboard: its pages weren't buttons, and Tab couldn't reach them. Each page is now a button named by number (and flag), the open page is marked and has focus, and Enter or Space opens a page.
- VoiceOver said nothing when a page turned (by pedal, swipe or key), so a page turn couldn't be confirmed without looking. Each turn is now announced, for example "Page 3 of 6, Courante" when a bookmark starts there.
- On touch screens the pen toolbar's *Done* button was 40 pt tall, the one control there under 44. It now matches the tools beside it.
- In a narrow window (Split View, Slide Over), settings rows with several choices squeezed their labels to a few letters, and the *Dim* page colour went off the edge. The choices now move under the label when a row is too narrow, and a long set wraps.
- A closed sidebar (the default on an upright iPad) was only moved off-screen: Tab and VoiceOver still went through its 20-odd items before reaching the library. It is now skipped while closed, and closing it moves focus to the Sidebar button.
- VoiceOver could not use the reader's page strip: the thumbnails were not buttons, and a bookmarked page read only as its bookmark name. Each thumbnail is now a button named by page number, bookmark and flag (for example "Page 3, Allemande, flagged"), and the open page is marked as current.

## [1.13.2] - 2026-12-11

### Fixed
- On touch screens, buttons in the reader's toolbars, the pen tools, menus and the sidebar are at least 44 × 44 pt, Apple's minimum for a reliable tap. They were 38 to 42. Mouse and trackpad layouts are unchanged.
- The pen toolbar only ever used half the screen width, so it wrapped into three or more rows and pushed the music down. It now uses the full width: two rows on an upright iPad instead of three, which gives the music 42 px more room while annotating.
- With Reduce Motion on, only page turns stopped moving. Now these stop moving too: sheets fade in instead of scaling, the sidebar, reader toolbars, messages and switches no longer slide, continuous scroll jumps instead of gliding, and the Try face gestures result doesn't pulse. Plain fades stay.

## [1.13.1] - 2026-12-11

### Fixed
- With *Try face gestures* open, leaving the app (Home, app switcher, lock) left the camera on in the background. The sheet now closes and the camera turns off, as when a score is closed.
- A page with no stored file showed a raw database error (“Failed to execute 'get' on 'IDBObjectStore'…”). It now shows the usual “File missing from storage”.

## [1.13.0] - 2026-12-11

### Added
- Settings › About shows the version number (for example *Standlight 1.12.1*).

### Fixed
- *Check for update* always said “You have the latest version”, even when it had just found a new one. New versions start installing straight away, and it only looked for one waiting. It also said that when the check failed offline. It now says whether a new version is downloading, the current one is the latest (with its number), or the check didn't complete.

## [1.12.1] - 2026-12-11

### Fixed
- The *Standlight updated* message could pop up over the music while reading and disappear after 6 seconds. In performance mode it wasn't shown at all, so the update went unannounced. It now waits until no score is open, stays up for 15 seconds, and still has its Reload button.
- The Home Screen app on iPad could go days without noticing a new version. It mostly resumes from the background, and the browser only looks for updates when the app loads. Now it also looks when it comes back to the front or back online, at most every 30 minutes, and shows the usual *Standlight updated · Reload* message when one is ready.

## [1.12.0] - 2026-12-11

### Added
- Reader shortcuts: **J** opens Jump To and **I** opens Import Music. They're listed under **?** and in the user guide, which now also describes how menus and sheets work from the keyboard.

### Fixed
- While annotating in the Home Screen app, the pen toolbar covered the top 16 px or so of the music. The space kept clear for it left out the status bar's height. The page is now laid out below wherever the toolbar actually ends, or above it when docked at the bottom.
- Continuous scroll in the Home Screen app: the first page, and any page jumped to, started under the iPad's status bar. The 1.10.0 fix only covered page-by-page reading. Scroll mode now leaves the status bar's height above the page, and the home indicator's below the last one.

## [1.11.0] - 2026-12-11

### Added
- Jump To lists the most recently opened scores before anything is typed (it used to start empty), leaving out the score already open. Enter in its search box opens the first result.
- Settings › Page Turning › *Try face gestures*: a sheet that shows Forward or Back for each wink or head turn it sees, with a count, without turning pages. It uses the same camera, model and calibration as the reader. Closing the sheet turns the camera off.

## [1.10.1] - 2026-12-11

### Fixed
- Pop-up menus (Tools, Library, Bookmarks and the others) couldn't be used from a keyboard: focus stayed on the button behind, and arrow keys turned the page underneath. Now a menu opened from the keyboard puts focus on its first item. Up and Down, Home and End move between items, Escape closes it and returns to the button, and Tab closes it. Screen readers announce it as a menu. A menu opened by tap looks the same as before.
- Keyboard in sheets opened from the reader: Escape did nothing while typing in a search box (Jump To). When it did close a sheet, it removed the bottom one without the usual close, so focus wasn't returned. Enter and Space on rows (the import options, Jump To results) did nothing. Now Escape closes the nearest menu or the top sheet, and Enter or Space opens the focused row.
- With a keyboard, Tab moved out of an open sheet (Import, Jump To, Settings panels and others) to the page behind it. Sheets are now dialogs: focus moves into a sheet when it opens and Tab wraps around inside it. Screen readers announce each sheet by its title.
- The reader's Library menu ended in an empty divider under a "Recent" title when no other score had been opened. Both now appear only when there are recent scores.

## [1.10.0] - 2026-12-11

### Added
- Import from inside the reader: *Import Music…* in the reader's Library menu, Tools menu and Jump To sheet. It opens the usual import options over the music, and the imported score opens when it's in. Options that move to another screen (Google Drive, Find Music, Switch from forScore) close the reader first.

### Fixed
- In the Home Screen app, the top of the music could sit under the iPad's status bar (clock, battery): pages were centered on the whole screen, including that strip. It showed with pages taller than US Letter, such as A4 or many scans, and with fit-width in landscape, which put the page right at the top edge. Pages are now laid out between the status bar and the home indicator. Nothing changes in a browser tab.
- Pages shook when turning: the default slide animation started the new page 40 px to the side and snapped it back. The default is now a crossfade, in which the page doesn't move and the outgoing page stays underneath until the new one is in. *Slide* is now a full page width. With Reduce Motion on, pages turn instantly.

## [1.9.0] - 2026-12-11

### Added
- Face-gesture page turns (opt-in, Settings › Page Turning › Face gestures): a wink (right forward, left back) or a head turn, read by the front camera with an on-device face model. Off by default; camera frames are not shown, stored or sent; the camera is on only while a score is open, with a label in the reader. The model (about 3 MB) downloads on first use and is kept for offline use across updates. No change to the Content Security Policy.
- Lasso select: with Select, a loop drawn around markings selects them (a straight diagonal drag still makes a box). A corner handle resizes the selection in proportion, including line widths, stamps and text, and undo reverses it.
- A stylus's eraser end (Surface Pen, Wacom and similar) erases score markings for that stroke, with any tool selected; the journal already did this.

### Fixed
- The Eraser missed the middle of long straight lines, such as ruler lines: it only checked the points a line was recorded with. It now checks the whole line.

## [1.8.0] - 2026-12-11

### Fixed
- The eraser-shaped button was Whiteout, which paints white over the printed music. The eraser icon now belongs to the Eraser, which removes markings only; Whiteout has its own icon and says what it does.

### Added
- Writing on a page with an Apple Pencil opens the pen tools and draws that stroke, without the pen button first. Not while Stage Lock is on; *Settings › Annotation* turns it off.

### Changed
- Tone: app text reports results calmly, without cheering or exclamation marks. Ten more messages that gave orders now say what is so; for example "Set up Google Drive in Settings first" became "Needs Google Drive set up in Settings", and "Open a score first" became "No score is open". The wording check now also flags exclamation marks, cheering words, orders ending in "first", and questions answered with an order.
- Wording: a few remaining messages gave instructions or suggestions (a Practice Spot's "try 120!", the storage protection note, a tour hint, two empty states, a hub sign-in message). They now state what is so. A new CI check flags advice phrases in app text.

## [1.7.1] - 2026-12-11

### Changed
- The test suite now also runs in WebKit, Safari's engine, on every pull request (all tests pass there; the two that record audio are skipped on the CI machine).

### Fixed
- In Safari's Private Browsing, importing a PDF (or saving a take or audio track) failed, because private sessions can't keep files in the browser's database. Files are now stored as raw bytes there, and open as usual.

## [1.7.0] - 2026-12-10

### Added
- **Journal handwriting:** an *Eraser* that removes whole strokes (a stylus's eraser button works too), *Undo* that also brings erased strokes back, and palm rejection: once a pen has been used, a resting hand doesn't draw and a finger scrolls. The handwriting toolbar wraps on narrow screens.
- **Score Info › Journal** opens the journal entries linked to that piece, and shows how many there are.

### Fixed
- Accessibility: closing any sheet hands focus back to what opened it. The reader's journal panel takes focus when it opens (the text box with a keyboard or mouse, the panel itself on touch). Journal rows and the handwriting area have screen-reader names.

## [1.6.0] - 2026-12-10

### Added
- **Tour and demo video:** a *Lesson notes* step. The demo now includes a lesson entry (typed notes and a handwritten crescendo hairpin) linked to the Arban studies, opened beside No. 28.
- **Journal sharing and export:** share one entry (its text, plus handwriting as a picture), or export the whole journal, or one piece's entries, as a single web page that opens anywhere and prints to PDF.

### Fixed
- Reopening a saved journal entry showed an empty text box, and typing in it replaced the earlier text. Entries now open with their text.
- The journal panel's "Edited" stamp is shorter, so the date stays on one line.

## [1.5.0] - 2026-12-10

### Added
- **Journal:** dated entries you type, write by hand (Apple Pencil, stylus or finger), or both. Link an entry to pieces. In the reader, *… › Journal Entry* opens a panel beside the music with that piece's earlier entries. Entries save as you go, appear in *Search everything*, and are included in backups, syncs and restore points. Nothing prompts you to write. (Storage upgrade: the database adds a `journal` store; existing data is untouched.)

### Fixed
- On a phone, a blank journal entry starts with at least 240 px of handwriting space instead of a short strip.
- Settings and Backup say "this device" instead of "this iPad", since Standlight also runs on phones and computers. "Match iPad" is now "Match system", and "iPad turned sideways" is now "Turned sideways (landscape)". The startup message lists the supported browsers. The storage note states Safari's actual 7-day rule.
- Erase Everything no longer says "Back up first!" or "Make sure you have a backup". The second confirmation shows when the last backup was made on this device. The restore option "Sync (recommended for your other device)" is now "Sync (for a backup from your other device)".
- Find Music says plainly when you're offline ("You're offline. Searching the online libraries needs a connection…") instead of showing "Failed to fetch" errors, and it doesn't try the network. An empty search now says "Nothing found for “…”" instead of advising what to type.

## [1.4.1] - 2026-12-10

### Added
- **The demo video has music:** a real recording of Bach's Prelude in C major (BWV 846), played by Kimiko Ishizaka and released CC0. It's credited in THIRD_PARTY_NOTICES, and CI checks the credit.

### Fixed
- While a score is open, Tab and screen readers no longer wander into the library hidden behind it. Focus moves between the reader's own controls and any open tool panels.
- Takes works from the keyboard. Opening the panel puts focus in it, and focus stays on Record/Stop while recording. Before, the once-a-second timer moved focus away, so a keyboard user could start a take but not stop it.
- Screen readers announce the tour's step dots by name ("Step 3 of 12: Markings") and mark the current step. They used to say only "button".
- Practice Spots, the tuner and MusicXML conversion state facts instead of giving advice. For example, "Three misses — try one step slower" is now "Three misses in a row at 60 BPM", and "Three clean — ready for 65?" is now "Three clean in a row · next step: 65 BPM". The user guide no longer claims one way of practicing is better.
- The Practice Dashboard only states facts. The heading "Keep these fresh (not played in 3+ weeks)" is now "Not played in 3+ weeks", and the tour describes the practice log the same way.
- On a phone, opening a tool panel (metronome, tuner, drone, Takes…) shrinks the others to their title bar, so several tools no longer stack up and cover the music. They keep running, and on an iPad or computer nothing changes.
- On a phone, the Practice Dashboard's 6-month grid now opens on the current week instead of six months ago.

## [1.4.0] - 2026-12-10

### Changed
- **Reopening the app picks up exactly where you were:** the open score and page, the bookmark, and your place in a setlist (or list), or the library page you were on if no score was open. A score you closed yourself isn't reopened, and anything deleted since is skipped.
- **The tour is a tour of the app now, not a script.** Each card explains the feature it shows, with no "Say" lines and no comparisons. It covers more of the app in 12 steps: library, page turns (including MIDI pedals), markings, per-section tempo, Practice Spots, **Takes**, drone and tuner, **practice log**, **Find Music**, backups (including password backups), MusicXML and Shared Hubs. The demo video follows it, with a new scene that records a take.

### Added
- **Takes for the whole piece or any section.** In the reader, *… › Takes* records the whole piece or one section (a bookmark or movement). Each take starts at the top of its section and remembers your page turns, so playback can turn the pages with you. It also keeps its tempo, date and length. Star the best take for each section, add notes, and compare your latest take with your best. Older recordings show up as whole-piece takes.
- **MIDI pedal page turning (opt-in).** In *Settings › Page Turning › MIDI pedals & controllers*, a sustain pedal turns forward and a soft pedal turns back, and *Learn* maps any other pedal, key or button. It uses the same double-turn guard as Bluetooth pedals. It needs Web MIDI (Chrome or Edge on Mac, Windows or Android; Safari on iPad doesn't offer it). The MIDI permission is only requested when you turn it on.

## [1.3.0] - 2026-12-10

### Added
- **Password-encrypted backups (optional).** *Backup & Restore › Back Up with a Password…* encrypts the whole backup on the device with AES-256-GCM, using a key derived from your password with PBKDF2-SHA-256 at 600,000 iterations. It works in 4 MB authenticated chunks, so large libraries don't need extra memory, and chunks can't be reordered, dropped or cut off unnoticed. Restoring an encrypted file asks for the password. A wrong password or a damaged file is refused cleanly and nothing is half-restored. Off unless you choose it; plain backups are unchanged.
- **README: an Accessibility row** in the features table (VoiceOver names, keyboard and switch access, the ? shortcuts sheet, AA contrast in both themes, every window size). The module and line counts are updated (32 modules, about 8,800 lines), and CI now checks them against the code.
- **Keyboard Shortcuts in the reader.** Press **?** (or choose *… › Keyboard Shortcuts*) to see every key: pedals, bookmarks, flags, metronome, setlist navigation and what Stage Lock allows.
- **Keyboard section in the user guide**: library navigation (Tab, Enter or Space, ⌘K, Escape), pedal keys, a table of the reader's single-key shortcuts, ink undo/redo, and what Stage Lock allows. CI checks that the table matches the keys the reader actually handles.

### Changed
- **A new look.** Clean neutral surfaces, system type throughout instead of serif headings, and one warm amber accent, in light and dark themes. There's a new app icon (a stand light over a pair of notes), and the demo video, highlights GIF and screenshots are refreshed. Every control is in the same place and works the same way.
- **freeScore is now Standlight:** *Your music, in its best light.* The new name is used everywhere: the app, the install name, the README, the docs, the demo page and the address (ananthsraman.github.io/standlight). Backups are now `.standlight` files. Your library and settings carry over untouched, and backups and Google Drive folders made before the rename still open and sync.
- The demo page shows just the video; the "What the video shows" list under it is removed. The captions in the video still describe each scene.
- A new test presses every reader shortcut listed in the user guide and checks its effect, including which keys Stage Lock lets through.

### Fixed
- **Older demo copies are cleaned up.** Rebuilding the Demo Tour used to leave earlier copies of its pieces behind, with markings that no longer lined up with the music. Now every earlier tour copy is removed and one fresh set is built, with its measured markings. Your own scores are never touched.
- **Invented placeholder pieces from early demos are removed for good**, including any copies sitting in Recently Deleted.
- **The real public-domain sample music is easy to find.** *Sample Music* is now always on the Home screen (it used to appear only in an empty library). Tapping it again opens *Library › Demo* instead of adding duplicates.

## [1.2.2] - 2026-12-10

### Fixed
- **Score Info opens for MusicXML scores.** Tapping a MusicXML score's title or *Info* did nothing (an error). This included the demo's *Minuet in G* and every transposed copy. Score Info now opens and notes "engraved from MusicXML (transposed up 2 semitones)".
- **Escape closes the nearest thing first, everywhere.** In the library, Escape with a menu open over a sheet (such as Score Info) closed the sheet and left the menu floating; it now closes the menu, then any tool panel, then the sheet.
- **Escape no longer closes the score from under an open menu or tool panel.** In the reader, Escape now closes an open menu first, then the frontmost metronome, tuner or other tool panel, then stops annotating, and only then closes the score.
- **Dark theme: selected chips, badges and the metronome's accented beat are readable again.** They used white text on the dark theme's light-blue accent (2.1:1); they now use the theme's dark accent text (8.5:1).
- **Light theme: sidebar headings and counts are a touch darker,** meeting the 4.5:1 contrast minimum (they were 4.4:1). A test now checks the theme colors in both themes.

### Changed
- A new test backs up a MusicXML score and its transposed copy, deletes both permanently, restores, and transposes again, checking that the original MusicXML file and the links between versions come back.
- A new test opens every non-destructive score menu action, reader menu entry and Score Info button for both a PDF and a MusicXML score and fails on any error, so a crash like the MusicXML Score Info one can't slip through again.

## [1.2.1] - 2026-12-10

### Fixed
- **Reader toolbar fits in Slide Over and on phones.** Under 400 px wide, *Display* and the *…* menu used to fall off the right edge. Now *Library*, *Flag page* and *Metronome* move into the *…* menu (Metronome is also under Audio tools), *Related* shows just its icon, and the setlist position (e.g. 1/6) stays visible.
- **Titles fit at every width, including Split View, Slide Over and Stage Manager.** The top bar gives the title or folder path its own row whenever it wouldn't fit, rather than cutting it to "Re…". *New Folder* and *Import Here* show as icons whenever the main area is under 1000 px wide (including landscape with the sidebar open). In Slide Over (320 px) only the current folder's name shows, and Back goes up a level. Section headers such as *Play All* wrap instead of running off the screen.
- **Keyboard and switch access.** Score cards, list rows, folder tiles, setlist rows and sidebar items could only be tapped. They can now be reached with Tab, are announced as buttons (score cards say their title and composer), and open with Enter or Space. Keyboard focus shows a clear ink-blue outline; taps don't.

## [1.2.0] - 2026-12-10

### Added
- **Sideways: two pages or one page fit to width.** Held upright the iPad shows one whole page; turned sideways it shows a two-page spread by default, or one page fit to width that turns in halves (*Display Options › Turned sideways*). It switches by itself on rotation, and the sideways choice never changes the upright view.
- **A real historical edition in the demo.** *Try a Demo Score* now includes Clementi's Sonatina Op. 36 No. 1 as a scan of G. Schirmer's printed edition (Sibley Music Library, via IMSLP), with a bookmark per movement, alongside the modern engravings. Credited in THIRD_PARTY_NOTICES.
- **Data format spec** ([docs/DATA_FORMAT.md](docs/DATA_FORMAT.md)): the `.freescore` backup file and every record in it (scores, bookmarks, setlists, Practice Spots, markings), with a compatibility promise. CI fails if the spec misses a backup key, setlist item type or marking type, and a test checks real backups against it.

### Changed
- **Demo media shows an upright iPad.** The demo video, poster, README highlights GIF and screenshots are re-recorded at 820 × 1180 in a portrait iPad frame, the way musicians use it on a stand. The demo page sizes the video to fit the screen, and the README shows the four screenshots in one row.
- **Upright iPad top bar.** Below 900 px wide (an iPad held upright), *New Folder* and *Import Here* show just their icons (names kept as tooltips and for VoiceOver), so folder names no longer get cut to "Re…".
- **Phone layout.** On narrow screens the title or folder path gets its own row, with the buttons and search below, so nothing overlaps. Deep folder paths show as *Files / … / parent / folder* (on phones, *… / parent / folder*); tap "…" for the levels in between. The current folder's name shortens last, after the search box.
- **Folders up front.** The demo tour keeps its music in nested folders (*Demo Tour › Etudes*, *Demo Tour › Repertoire › Minuet in G*; existing tour libraries are moved in place) and opens with the folder tree. The README, user guide and lesson kit lead with real nested folders and imports that keep their structure.
- Folder tiles use a plain ink-blue folder icon unless you give the folder a color.
- User-facing text now uses US spelling throughout (practice/practiced, color, license, catalog, organization). Stored data and backups are unchanged.

### Fixed
- VoiceOver: every stamp button now has a spoken name ("Valves 1 and 3", "Double tongue (T-K)", "Harmon mute"), and the page slider, metronome tempo, tuner pitch and note names, drone sound, scroll speed and playback position controls are labeled.
- Libraries that tried an early demo still held its placeholder pieces (for example *Flexibility & Tonguing Studies* and *Morning Fanfare*), with markings that no longer matched anything. They are moved to Recently Deleted once, with Undo; nothing else is touched.
- Thumbnails of dense pages (the reader's page strip, library cards, menus) showed staves as solid black bars. Pages are now rendered large and shrunk smoothly, at Retina size. Existing thumbnails are rebuilt quietly in the background.
- Counts read correctly in the singular: "1 score", "1 item", "1 folder" (they said "1 scores").

## [1.1.0] - 2026-12-10

### Changed
- **Classic look.** A light, warm paper theme by default (Dark and Match iPad remain in Settings), one ink-blue accent, a serif for score titles and headings, a plainer sidebar, and sentence-case headings. Home is calmer: setlists and pinned items are plain lists, and the tools are a single row. Practice Spots are marked in red pencil. Emoji and celebratory messages are gone from the interface.
- **Demo leads with PDF reading.** The tour, the demo video, the README highlights GIF and the demo page now start with page turns, Stage Lock, markings, per-section tempos and Practice Spots. MusicXML transposition is one short scene near the end, and Find Music lists the PDF libraries first, with OpenScore's MusicXML as a bonus.
- The demo video, poster and GIF are shown inside an iPad frame; the intro and outro cards are plain, without gradients.
- The tour's practice setlist plays the two Arban bookmarks before the MusicXML part (existing tour libraries are updated in place), and the drone step uses the Arban book's key.

### Fixed
- MusicXML songs, piano music and quartets (for example from OpenScore) are now engraved at a print size that suits their number of staves. Schubert's *Die Forelle* now fills 4 pages instead of 16.
- The built-in IMSLP search failed in every browser: the app's security policy (correctly) blocks IMSLP's script. IMSLP searches and *Look up on IMSLP* now open IMSLP's own site.

### Added
- **Find Music**: one search across OpenScore, Mutopia, IMSLP and CPDL, with a library picker (remembered). Every result shows licence and edition. One-tap import only for CC0 OpenScore MusicXML; Mutopia, IMSLP and CPDL open their own sites.
- **Duplicate check on import**: importing a PDF you already have asks *Keep both*, *Merge* (one score shown in both folders) or *Skip*, with an option to apply it to the rest of the import. Nothing is shown when there's no match.
- **Notes** on scores and setlists: plain dated notes in Score Info and a setlist's Info & Notes, saved straight away and included in backups and syncs (not in shared hubs).
- **Record and compare in Practice Spots**: record a take inside a spot, play the latest, or compare it with an earlier one. Takes keep their tempo, stay on the device, and are included in backups and syncs.
- **Rehearsal-mark jumps**: tap each printed letter once (score menu › Rehearsal Marks), then *Go to* › letter F. Works from inside a bookmark, links can land on a letter, and there's a *Go back* banner. Nothing appears until you set marks up.
- **Next-page preview**, off by default. In single-page view, a strip under the page shows the first line of the next page, skipping the blank top margin. Turn it on in Settings › Page Turning or the reader's display options.
- **Performance mode for setlists**, off by default. Start it with **Perform** on a setlist, from the reader's display options, or in Settings › Page Turning. It turns on Stage Lock, keeps the screen awake, hides messages and Practice Spot boxes, and shows a quiet "Next: …" hint on the last page of each piece. Press and hold the page to unlock.

## [1.0.2] - 2026-12-09

### Changed
- All demo music is now real public-domain repertoire from the Mutopia Project, credited in THIRD_PARTY_NOTICES.md:
  - Demo library: Bach's *Brandenburg Concerto No. 2* (full score linked to its trumpet part), *Cello Suite No. 1* and *Prelude in C*, and Tallis's *O nata lux*.
  - Demo Tour: the *Minuet in G*, BWV Anh. 114, and Arban's *First Studies*.
  - The pieces written for the project and the note-generating demo engraver are gone.
  - Screenshots, demo video and GIF re-recorded.
- The backup reminder is now off by default. You can still turn it on in Settings.

### Fixed
- Demo markings now land on the music. The video's pencil circle used fixed screen pixels and circled blank paper. It is now placed from the page itself, and the tour's circle, note and Practice Spot are measured against the printed staves. A test checks this.

### Added
- `scripts/check_demo_kit.py` (in CI) fails the build if a file in `app/demo-kit/` isn't credited as public domain.

## [1.0.1] - 2026-12-09

### Added
- A 90-second captioned demo video, published at [demo.html](https://ananthsraman.github.io/freescore/demo.html), and a highlights GIF in the README.
- `scripts/make_demo_media.py`, which records both from the built-in tour in a fresh browser profile. It needs no ffmpeg: Chrome encodes the MP4 itself.

### Fixed
- Demo tour: moving on from the "Linked versions" step left the Related menu's invisible backdrop in place, so the next tap did nothing.

## [1.0.0] - 2026-12-09

First public release.

### Added
- Offline-first PWA reader: two-up, half-page and continuous layouts; pedals with a double-turn guard; Stage Lock.
- Annotations with live low-latency ink, layers, about 160 stamps including a winds & brass set.
- Library with real folder paths, aliases, smart setlists, duplicate finder, IMSLP search, forScore migration.
- Practice tools: Practice Spots tempo ladder, per-movement metronome tempos, drone, tuner, recorder, practice log.
- MusicXML import and one-tap transposition; guided conversion for PDFs and scans.
- Backups that include every PDF, restore points, two-way device sync, and Shared Hubs from Google Drive, Dropbox and OneDrive.
- Security hardening: Content Security Policy, safe link handling, sanitised hub data, PKCE OAuth with memory-only tokens.
- A browser test suite with 48 tests, run headlessly in CI; GitHub Pages deployment.
