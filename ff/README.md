# FF Commander Codex

A Final Fantasy *Magic: The Gathering* Commander encyclopedia and deck builder.
Every card it suggests was printed in a Final Fantasy product, so every deck it
builds is one you can put together from Final Fantasy cards.

## What's in it

- **Commanders**: all 210 legal commanders from Final Fantasy (FIN), Final
  Fantasy Commander (FIC) and Through the Ages (FCA), grouped by color
  identity (mono, guilds, shards, wedges, four- and five-color). Filter by
  color pair, search, and sort by popularity or FF-only power.
- **Commander pages**: a researched write-up for each one (how it plays, how
  it wins, strengths, weaknesses, play tips), 2 to 4 linked core synergies,
  the key FF cards, combos, outside-the-set synergies with reasons, and the
  real EDHREC meta: deck count, popular themes, average type split, and the
  FF cards players over-play with that commander. Partner commanders can be
  paired.
- **Synergies**: 36 synergies (set mechanics like Job Select, Summons, Towns
  and Tiered; archetypes; creature types; deck roles). Each page lists every
  FF card with that synergy, filterable by color, the commanders built around
  it, and a Scryfall search for the same synergy outside the FF sets.
- **Deck builder**: builds a full 100 from the FF pool, then lets you edit it.
  It shows the mana curve, role gauges (ramp, draw, removal, wipes,
  protection), color pips, price and game changers. Export or import plain
  lists that Moxfield, Archidekt, ManaBox and TCGplayer accept.
- **Roll**: the dice pick a commander, two of its synergies and one wildcard
  synergy its colors support, then build a randomized but tuned deck.
- **Collection**: mark the FF cards you own. The builder flags what you still
  need, and the dice can build from only your cards.
- **Guide**: set mechanics, the four precons, meta notes and the deck template.

### How decks are built

About 36 lands (37 for expensive commanders, 35 for cheap two-color ones),
then roughly a third of the spells straight from the chosen synergies, then
role minimums (10 ramp, 9 to 10 draw, 8 removal, 2 wipes, 2 protection), then
the best remaining cards. Card scores combine EDHREC synergy and inclusion
with that commander, the researched key-card list, the chosen synergies, and
the card's overall EDHREC popularity. 6+ drops are capped at 8 and 7+ drops at
3 unless Big Mana is a theme. Basics are split by color pips.

## Using it

| Where | How |
|---|---|
| Phone (best) | Open the hosted site, then *Add to Home Screen*. It installs as an app and works offline after the first visit. |
| Linux desktop | `bash ff/linux/install.sh` adds **FF Commander Codex** to your app menu. It opens in an app window if Chromium, Chrome, Brave or Edge is installed. |
| Anywhere, offline | `ff/dist/ff-commander.html` is one self-contained file. Open it in any browser. |

### Sending decks to Kami Deck Lab

The Codex only builds from Final Fantasy cards. To add any card, press **Send to Deck Lab** on the
Deck page: it opens Kami Deck Lab (a separate app) with the deck. Decks coming back from Deck Lab open
in the Codex with every card kept; cards that aren't Final Fantasy show in an **Outside FF (from Deck
Lab)** group. Rebuild only uses FF cards, so it drops outside cards. If the commander isn't an FF one,
the Codex says so and leaves your open deck alone. Your previous deck is saved as
"<commander> (before import)" first.

This works through two link schemes. `bash ff/linux/install.sh` registers `ffcodex:` and copies
`ff-index.json` (FF card and commander names, built by `npm run ff:build`) for Deck Lab. A hand-made
link looks like `ff-commander.html#import?name=..&list=<url-encoded list>`, where the list has
`Commander` and `Deck` headers (or `*CMDR*` lines). Limit: 20 000 characters, 300 lines.

Card images come from Scryfall when online. Without a connection, cards are
drawn as text with their full rules.

Saved decks and your collection live in the browser you use. Export to keep a copy.

## Rebuilding the data

```bash
npm run ff:fetch   # Scryfall card pool + EDHREC meta for every commander
npm run ff:build   # writes ff/dist/ (single file, web build, hosted PWA build, ff-index.json)
```

- `ff/scripts/synergies.mjs` is the synergy taxonomy and card tagger.
- `ff/research/out/*.json` holds the commander write-ups. `batch*` files are
  first drafts and `deep*` files are expanded rewrites that override them.
  `python3 ff/research/validate.py <file>` checks a file's schema and that
  every key card is really in the FF pool.
- `ff/app/app.html` is the whole app: one HTML file, no framework.

Data: card text, prices and images from [Scryfall](https://scryfall.com);
play statistics from [EDHREC](https://edhrec.com). Not affiliated with Wizards
of the Coast or Square Enix.
