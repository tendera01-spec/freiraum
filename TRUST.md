# Freiraum Trust Sheet

**Version 1.3** · file `freiraum.html`
**SHA-256** `17d4786e9fbfc63b2bb7d6e271c85f254bb9268d4dbc347ad51d2d0b635f79d4`

Freiraum maps your Mac's storage and shows what you can clear. This sheet lists every commitment Freiraum makes and how you can check each one yourself. Every claim comes with a way to verify it.

[Deutsche Fassung](TRUST.de.md)

## The five commitments

| | Commitment | How it is built | How to check it |
|---|---|---|---|
| 1 | **Reads only.** | Scanning runs fixed, read-only commands: `du`, `find`, `stat`, `head`, `md5`, `df`. Only folder paths are passed in as arguments. A built-in guard checks every command against a fixed allowlist before it starts and blocks everything else (see below). | The in-app log lists every command with its time. In the code: `grep -nE "spawn\(\|exec\(" freiraum.html` shows one `spawn` (inside `run`) and the `exec` calls listed below. |
| 2 | **Moves only what you confirm.** | `trashItem` is called only from the confirmation dialog, and only for paths that pass `canTrash()`. | `grep -n "F.trash(" freiraum.html` shows a single call, inside the confirmation handler. The log shows a "Trash" entry only after you confirm. |
| 3 | **Never deletes permanently.** | Everything goes to the macOS Trash and can be put back. Freiraum never empties the Trash. | `grep -cE "\.rm\(\|rmdir\(\|unlink\(\|rm -" freiraum.html` returns `0`. |
| 4 | **Nothing leaves your Mac.** | No network APIs, no external URLs, the font is embedded. | `grep -cE "fetch\(\|XMLHttpRequest\(\|new WebSocket\|sendBeacon\|EventSource" freiraum.html` returns `0`. `grep -oE "https?://[^\"' )]+" freiraum.html` returns nothing. |
| 5 | **Open and traceable.** | One single file with readable code. | `shasum -a 256 freiraum.html` must match the checksum at the top of this sheet. |

## Built-in guard

Every command passes the function `guard()` before it starts. It allows exactly:

- `du` with fixed flags (`-k -x -d N` or `-sk`), `md5 -q`, and the five fixed shell scripts in `SCRIPTS`
- `df -k /`, `open` and `open -R` for a single quoted path, the Finder fallback for the Trash, and the System Settings link
- paths inside your home folder, your temporary folder or `/Applications` only, never with `..`

Anything else is not run. It shows up on screen and in the log as "Blocked". Check: `grep -n "function guardCheck" freiraum.html`.

The guard lives in the same file as the rest of the code. It stops mistakes, not someone who changes the code on purpose. That is what the checksum is for: any change to the file changes it.

## Automated test

`tests/` contains an end-to-end test with 71 checks. It simulates the Claude desktop environment, including the macOS privacy lock on the Trash, and clicks through every button: scan, diagram, Show in Finder, the confirmation dialog, Move to Trash, Open Trash, the activity log, language, theme, cancel, restart, and the guard (no false alarms, foreign commands blocked). Run it with `cd tests && npm install && npm test` (needs Google Chrome).

## What Freiraum writes

Two files, nothing else:

- `~/Library/Application Support/Freiraum/scan.json`: the last scan result
- `~/Library/Application Support/Freiraum/protokoll.json`: the activity log (last 2,000 entries)

Moving items to the Trash happens only after your confirmation (commitment 2).

## Every command Freiraum runs

| Command | Purpose |
|---|---|
| `du -k -x -d N <folder>` | Folder sizes |
| `du -sk <paths>` | Size of single items |
| `find <folder> ... -exec stat -f '%z %N'` | Installers in Downloads (`.dmg`, `.pkg`, `.mpkg`, `.xip`) |
| `find <home> -xdev -type f -size +50M ... \| xargs stat -f ...` | Large files (size, last access, last change) |
| `find <home> -maxdepth 4 ... -name '*.photoslibrary' ...` | Photos and Lightroom libraries |
| `find <tmp> -mindepth 1 -maxdepth 1 -mtime +7 -exec du -sk` | Temporary files older than 7 days |
| `head -c 4194304 <file> \| md5 -q` and `md5 -q <file>` | Duplicate check (compares file contents) |
| `df -k /` | Disk size and free space |
| `open "x-apple.systempreferences:..."` | Opens System Settings, only when you click the button for it |
| `open <folder>` / `open -R <file>` | Shows a folder or an item in Finder, only when you click "Show in Finder" or "Open Trash" |
| `osascript -e 'tell application "Finder" to open trash'` | Fallback for "Open Trash", used only if `open` fails |

## Locked locations

These can never be moved to the Trash: your home folder itself, `Library`, `Library/Caches`, `Library/Application Support`, `Library/Containers`, `Documents`, `Desktop`, `Downloads`, `Pictures`, `Movies`, `Music`, `.Trash`, `Library/CloudStorage`, `Library/Mobile Documents`, and anything outside your home folder and your temporary folder.

Cloud folders, photo libraries and the Downloads folder as a whole can only be shown in Finder. Nothing inside a synced folder can be moved to the Trash: Dropbox, Google Drive, OneDrive, Box, `Library/CloudStorage`, `Library/Mobile Documents`, and `Desktop` and `Documents` when they sync with iCloud. Deleting there would delete in the cloud too.

## Trust Protocol 1.0, self-declared

Freiraum 1.1 was checked against Trust Protocol 1.0 on 29 November 2026 by its author, Gregor Adam Myszor. This is a self-declaration. Nobody independent has reviewed it yet.

**Proofs: 3 of 5.** Promise, mechanism and evidence are on this sheet. Users (trust measured with five real users) and review (an independent body) are open.

| | Check | Result | Evidence |
|---|---|---|---|
| 1 | Right and current | passes | Sizes come from `du`, every result carries the date and time of the scan. Folders macOS protects are named as missing from the totals. |
| 2 | Usable and consistent | passes | 71 end-to-end checks click through every button. A failed action reports at the place of the action. |
| 3 | Accessible | passes | axe-core, WCAG 2 A and AA rules: 0 violations on the start screen and the result screen, light and dark. Every control is reachable by keyboard. Found and fixed in 1.1: two contrast values, one chart without a name. |
| 4 | Fast | passes | The file loads in about 0.1 s. The scan takes one to five minutes, says so before it starts, shows progress and can be cancelled. |
| 5 | Says what it does not know | passes | "Possible duplicates", "usually", sample data labelled as sample data, protected folders counted and named. |
| 6 | Open about itself | passes | Author and contact in the footer, free of charge, limits stated in the app and below, version and change log on this sheet. Freiraum contains no AI model. |
| 7 | The right technology for the job | passes | Fixed commands and fixed rules, so the same disk gives the same result. The decision what goes stays with you. |
| 8 | Secure, and the data stays yours | passes | Commitments 1 and 4. Two local files, nothing else. |
| 9 | Control and a way back | passes | Everything goes to the Trash and can be put back, the scan can be cancelled, every action asks first. Contact: mail@gregoradammyszor.com. |
| 10 | Fair by design | passes | No account, no upgrade, no preselected option, no countdown. "Cancel" stands first in the confirmation dialog. |
| 11 | Harm scan | passes | See the list below, dated 29 November 2026. |

### Harm scan

Builds on Designit's Do No Harm framework for design. Owner of every measure: Gregor Adam Myszor.

| Who | Worst case | Severity, likelihood | Measure |
|---|---|---|---|
| You | A file you still need goes to the Trash and the Trash gets emptied. | critical, unlikely | Trash only, never emptied by Freiraum, size and path before every action, your own folders locked. |
| You | You trust a "safe to clear" label and an app loses data. | medium, unlikely | The safe group holds caches and installers only. Each entry says why, and to quit the app first. |
| Others | A shared cloud folder is deleted and disappears for everyone. | critical, unlikely | Cloud folders are locked. They can only be shown in Finder. |
| Others | Someone passes on a changed copy that does more than this sheet says. | critical, unlikely | Checksum on this sheet, one readable file, the log of every command. |
| Wider context | People get used to granting "full access" to small tools. | medium, likely | The limit is stated in the app. The guard and the log show what was actually used. |
| Environment | None found. Freiraum runs locally and uses no server. | low | Reviewed again with every version. |

No risk is both critical and likely.

## Limits, stated openly

- The "full access" prompt comes from Claude and technically allows more than Freiraum uses. What Freiraum actually does is listed above and in the in-app log.
- Freiraum runs inside the Claude desktop app. Freiraum itself sends nothing. The host app's own network traffic is outside Freiraum's control.
- Accessibility was tested with an automated tool and by keyboard, not yet by a person using a screen reader.
- The eleven checks were done by the author, not by an independent body.
- The code has not been independently reviewed yet. Once it is, the reviewer, the date and the findings will be listed here.
- The checksum is valid for version 1.3 only. Every new version gets a new checksum.

## Requirements

A Mac with the Claude desktop app and a Claude account. Freiraum installs from Claude as an app ("Install as app"). Opened in a browser, it shows sample data only.

## Changes

- **1.3, 10 December 2026.** Fixes from the first outside review: nothing inside a synced folder can go to the Trash, also iCloud Desktop and Documents. A duplicate's original is no longer offered as a video or an old file at the same time. The test folder is now in the repository, 71 checks. The app says that the eleven checks ran on 1.1.
- **1.2, 10 December 2026.** The trust ladder in the app shows only the three proofs reached. The two open proofs stay listed on this sheet. The checks above were run on 1.1; 1.2 changes the display only. No change to scanning or to the Trash.
- **1.1, 29 November 2026.** New mark (Trust Protocol 1.0, self-declared, five proofs). Eleven checks and harm scan on this sheet. Better contrast for grey text, the chart has a name for screen readers, author and contact in the footer. No change to scanning or to the Trash.
- **1.0, 28 November 2026.** First version.

## Report a problem

Found something that contradicts this sheet? Write to mail@gregoradammyszor.com. A broken commitment is a bug with top priority.

Gregor Adam Myszor · gregoradammyszor.com