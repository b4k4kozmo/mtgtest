# Deck bridge: FF Commander Codex <-> Kami Deck Lab

Designed 28 Nov 2026 (Opus). Spans two repos: this one (`ff/`) and `~/Projects/kami-desktop` (Deck Lab).

## 1. What Cosmo asked for
"Bring over that executable [the FF Codex Linux build] ... integrate it with our current deck building
system ... a way that doesn't water it down, so that we can add cards from outside, but the deck generator
still focuses on Final Fantasy cards, but we can make edits to it with any of the cards. Maybe just 2
separate apps, but there's a clean way to send the deck list to the other app, like with a button."

So there are still two apps. The **Codex** generates and analyses decks from Final Fantasy cards only.
**Deck Lab** edits with any card in Scryfall. One button in each app sends the open deck to the other.

## 2. What exists
| Piece | Where |
|---|---|
| Codex app (one HTML file, no framework) | `ff/app/app.html`; `deckText(m)` ~l.528, `exportModal` ~l.532 (has a list importer that keeps non-FF cards), `route()` ~l.659, `vDeck()` ~l.455, deck state `deck = {cmd, partner, cards[], themes[]}` in localStorage `ff.deck`, saved decks `ff.saved` |
| Codex build | `ff/scripts/build.mjs` -> `ff/dist/ff-commander.html` (data inlined), `ff/dist/web/`, `ff/dist/pages/`. Run `npm run ff:build` |
| Codex Linux installer | `ff/linux/install.sh` -> `~/.local/share/ff-codex/{ff-commander.html,ff-codex,icon.png}` + `~/.local/share/applications/ff-codex.desktop`. The launcher opens Brave/Chromium with `--app=` and its own profile dir |
| Deck Lab window | `kami-desktop/ui/DeckLab.qml` (qml6 Window), launched by `kami-desktop/bin/kami-decks` |
| Deck Lab backend | `kami-desktop/kamid/mtg.py` (`import_text`, `save`, `stats`, `export_text`), routes in `kamid/kamid.py` `/api/mtg/*` (token header `X-Kami-Token`, token in `~/.local/share/kami/token`) |

## 3. Design

### 3.1 Transport: two URL schemes
- `kamideck:` opens Deck Lab. `ffcodex:` opens the Codex.
- Why schemes: the Codex is a `file://` page in a browser. It can't read the Kami token, and an open
  token-less POST endpoint on kamid would let any website write decks. A scheme handler runs as Cosmo,
  reads the token itself, and the browser asks once before it hands a link to `xdg-open`.
- Both are registered with `.desktop` files that carry `MimeType=x-scheme-handler/<scheme>;` and
  `Exec=... %u`, then `xdg-mime default <file>.desktop x-scheme-handler/<scheme>`.

URL shape (the same for both):
```
kamideck:import?name=<urlenc>&src=ff-codex&themes=<urlenc comma list>&list=<urlenc deck text>
ffcodex:import?name=<urlenc>&src=deck-lab&list=<urlenc deck text>
```
The deck text uses section headers that both apps read:
```
Commander
1 Cloud, Ex-SOLDIER

Deck
1 Sol Ring
1 Buster Sword
...
```
Caps: the receiver rejects a `list` over 20 000 characters or 300 lines (a 100-card list is ~2.5 KB).

### 3.2 Codex side (this repo)
1. **Send to Deck Lab** button in `vDeck()` next to Export: builds the URL above from the open deck
   (commander + partner in the Commander section, `deck.cards` counted into the Deck section, themes =
   synergy names of `deck.themes`) and sets `location.href` to it. A small line under the buttons:
   "Opens Kami Deck Lab, where you can add any card."
2. **Inbound import**: `route()` handles a hash `#import?<same query>`. It parses `list`. The Commander
   section, or lines ending `*CMDR*`, gives the commander, matched to `bySlug` by card name. A second
   commander line becomes the partner if `partnerOptions` allows it.
   - If the commander isn't an FF commander, show a `.win` panel: "<name> isn't a Final Fantasy
     commander, so the Codex can't analyse this deck. Edit it in Deck Lab." Don't change the deck.
   - Otherwise, if the current deck has cards, push it into `ff.saved` first, named
     "<commander> (before import)" (never lose work). Then set the deck: cards kept by name, non-FF cards
     included (the importer already keeps and marks them), themes from the commander's defaults. Save,
     toast "Imported from Deck Lab: N cards, M from outside FF", and replace the hash with `#deck`
     (`history.replaceState`, so a reload doesn't import twice).
3. **Outside cards stay visible**: in `vDeck()` a card name that isn't in the FF pool is already kept. Make
   sure it shows in its own group "Outside FF (from Deck Lab)", with name and a Scryfall link
   (`https://scryfall.com/search?q=!"<name>"`), and counts toward the 100. The generator (`generate`,
   `roll`) keeps using only FF cards. Rebuild does not keep outside cards. That's expected, so say so
   in a `title` on the Rebuild button.
4. **`ff-index.json`** for Deck Lab, written by `build.mjs` to `ff/dist/ff-index.json`:
   ```json
   {"built":"2026-11-28","sets":["fin","fic","fca","pfin","rfin","afic"],
    "cards":["Buster Sword","Cloud, Ex-SOLDIER", "..."],
    "commanders":{"Cloud, Ex-SOLDIER":{"slug":"cloud-ex-soldier","tagline":"...","archetype":"...",
       "synergies":["Equipment","Voltron"],"decks":1234,"rank":56,"power":7,
       "themes":["Equipment","Voltron","Humans"],"key":["Buster Sword","..."]}}}
   ```
   Names only (front face and full name both fine). Keep it under ~300 KB.
5. **Installer** (`ff/linux/install.sh`): also copy `ff-index.json` to `~/.local/share/ff-codex/`. Register
   `ffcodex:` (the `ff-codex.desktop` gets `MimeType=x-scheme-handler/ffcodex;` and `Exec=<launcher> %u`).
   The launcher turns `ffcodex:import?...` into `file://.../ff-commander.html#import?...` and opens that.
   With no argument it opens the page as now. Re-running the installer must be safe.

### 3.3 Deck Lab side (`~/Projects/kami-desktop`)
1. `mtg.py`:
   - `ff_index()` loads `~/.local/share/ff-codex/ff-index.json` (cached by mtime). It returns None if the
     file is missing, and every FF feature then quietly hides.
   - `stats()` adds `ff: {"count": n, "of": nonbasic total, "cards": [names in pool], "commander": <index
     entry or null>}`.
   - `parse_link(url)` turns a `kamideck:` URL into `{name, src, themes, list}`, enforcing the caps; it
     raises ValueError when they're broken.
   - `import_link(url)` -> `import_text(None, list)`, then sets `name`, `source` ("ff-codex"), `themes`,
     saves, and returns the deck id plus `missing`.
   - `codex_link(did)` builds the `ffcodex:` URL from `export_text`.
   - Routes: `POST /api/mtg/import-link {url}` and `GET /api/mtg/codex-link?id=`.
2. `bin/kami-decks-link` (Python, run by the scheme handler): reads the token, POSTs `import-link`, then
   starts Deck Lab opened on the new deck. If kamid is down, `notify-send` the error. Plus a desktop file
   `kami-decks-link.desktop` (NoDisplay=true, `MimeType=x-scheme-handler/kamideck;`) installed by the
   repo's install path, or by a `--install` flag on the script. The builder picks one and writes it in
   the handoff.
3. `bin/kami-decks` passes an optional deck id through, and DeckLab.qml opens it on start.
4. `DeckLab.qml`:
   - An **FF only** chip next to the existing colour-identity toggle. When on, it adds
     `(e:fin OR e:fic OR e:fca)` to the search.
   - In the deck list, a small `✦` before names in `st.ff.cards`, and a line "FF cards 62/64" in the
     stats.
   - When `st.ff.commander` is set, a compact **Codex** panel: tagline, archetype, synergy chips, "EDHREC
     1 234 decks", and an **Open in FF Codex** button (`GET codex-link`, then
     `Qt.openUrlExternally(url)`).
   - Where the deck has `source == "ff-codex"`: "from FF Codex · <themes>" under the name.
   - Uses Theme tokens and the Chip component. A new panel title gets a `Theme.ruby` entry.

## 4. Out of scope
- Live sync between the apps. Each send is a one-off copy.
- Merging the apps, or putting non-FF cards into the Codex generator.
- Any new network calls in the Codex. Card prices or images for outside cards in the Codex.
- Changing Deck Lab's existing advise, hand or import flows.

## 5. Steps and checks
1. Codex `ff-index.json` in build. Check: `npm run ff:build` prints the card count, and
   `node -e "const j=require('./ff/dist/ff-index.json');console.log(j.cards.length,Object.keys(j.commanders).length)"`
   prints ~1000 cards and 210 commanders.
2. Codex Send button, inbound `#import?`, outside-cards group. Check: open
   `ff/dist/ff-commander.html#import?name=T&list=Commander%0A1%20Cloud%2C%20Ex-SOLDIER%0A%0ADeck%0A1%20Sol%20Ring%0A1%20Llanowar%20Elves`
   headless (`brave-browser --headless --dump-dom` or a node DOM check) and see the deck holds Sol Ring
   and the outside group lists Llanowar Elves. Rebuild dist.
3. Installer and scheme. Check: `bash ff/linux/install.sh`, then `xdg-mime query default x-scheme-handler/ffcodex`
   prints `ff-codex.desktop`.
4. Deck Lab backend plus tests (`tests/test_mtg_bridge.py`: `parse_link` caps, `ff` stats with a fake
   index, `codex_link` round-trip). Check: `python3 -m pytest tests -q` passes all.
5. `kami-decks-link`, scheme registration, deck id on launch. Check: run `kami-decks-link 'kamideck:import?...'`
   against live kamid after a restart. Deck file appears in `~/.local/share/kami/mtg/decks/`. Delete it afterwards
   with `POST /api/mtg/delete` (moves it to trash).
6. DeckLab.qml UI. Check: launch, journal or stderr has no QML errors, screenshot shows the Codex panel on
   the FF deck.

## 6. Needs Cosmo
- Clicking the buttons for real (the browser's one-time "open xdg-open?" prompt), FF only chip, visual check.

## 7. Open questions
- Codex build (28 Nov): `ff-index.json` has 746 names (711 cards plus front faces of 35 double-faced cards), not ~1000;
  that is the whole FF pool. Slug uses the same rule as the app's `slug()`.
  Theme and synergy names are sent comma-joined, so the one synergy name that has a comma loses it.
- Import: a second commander that isn't a legal partner is kept as a normal deck card. `Sideboard`, `Maybeboard`
  and `Companion` sections are skipped and counted in the toast. Themes come from the commander's defaults (the
  `ffcodex:` URL carries none). A rejected import (non-FF commander, empty or oversize list) shows the panel above
  the current deck and still swaps the hash to `#deck`.
- The "before import" save is not capped at 30 (the Save button still caps).
- Brave `--headless --dump-dom` hung here even on a blank page; checks ran through Brave's DevTools port instead.
- Real Brave launch of `ffcodex:` links and the browser's one-time prompt are untested (needs Cosmo).
- Deck Lab (28 Nov): registration is `bin/kami-decks-link --install` (desktop file + xdg-mime), not install.sh. The deck id is passed
  before the token (`kami-decks <id>`) because `Api.token` is the last argument. `ff.of` counts non-basic cards, so basics never lower the ratio.
  `codex_link` drops the Sideboard (the Codex skips it). `import_link` always makes a new deck, and raises (removing its own empty file) when no card resolves.
  `src` other than `ff-codex` is stored as `link`. FF only uses `(e:fin OR e:fic OR e:fca)` as written; `ff-index.json` also lists `pfin`/`rfin`, left out.
  The chip, Codex panel and star all hide when `st.ff` is null (no index). With no deck open there is no `st`, so the chip is also hidden then.
  Opening a link while Deck Lab is already open starts a second window.

## 8. Status
- [x] 1 ff-index.json
- [x] 2 Codex send / import / outside group
- [x] 3 Installer + ffcodex scheme
- [x] 4 Deck Lab backend + tests
- [x] 5 kami-decks-link + kamideck scheme
- [x] 6 Deck Lab UI
