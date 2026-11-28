// The synergy taxonomy: every theme a Final Fantasy card can belong to.
// Each theme is matched against a card's rules text and type line. A card
// that *pays off* a theme and a card that *enables* it both get the tag,
// because a deck built around the theme wants both.
//
// `kind`: 'theme' is an archetype you can build around; 'role' is a job every
// deck needs filled (ramp, draw, removal...). `edh` is the matching EDHREC
// theme slug, used to link out for cards beyond the FF sets.

const T = (re) => (c) => re.test(c.t);
const O = (re) => (c) => re.test(c.o);
const any = (...fs) => (c) => fs.some((f) => f(c));
const notLand = (f) => (c) => !/\bLand\b/.test(c.t.split(' // ')[0]) && f(c);

export const SYNERGIES = [
  // ---------- Final Fantasy set mechanics ----------
  { id: 'equipment', kind: 'theme', name: 'Equipment & Job Select', edh: 'equipment',
    blurb: 'FF weapons and Job Select gear. Job Select equipment makes a 1/1 Hero and attaches itself, so each one is a creature plus a buff. Payoffs: Cloud, Midgar Mercenary doubles equipment triggers; Gilgamesh, Sephiroth Fallen Hero, Lightning and the Warrior of Light reward suiting up.',
    test: any(T(/Equipment/), O(/\bequip(ped|ment|s)?\b/i), O(/Job select/i)) },
  { id: 'summons', kind: 'theme', name: 'Summons (Saga Creatures)', edh: 'sagas',
    blurb: 'Summon: cards are Saga Creatures that tick up a chapter each turn and then sacrifice themselves. Proliferate adds lore counters to fire chapters early; flicker, Teachings of the Kirin and Tom Bombadil-style effects reset them; Yuna, Rydia and Summoner\'s Grimoire are payoffs.',
    test: any(T(/Saga/), O(/\bSaga\b|lore counter|Summon\b|\bchapter\b/i)) },
  { id: 'towns', kind: 'theme', name: 'Towns & Lands Matter', edh: 'lands-matter',
    blurb: 'Town is a new land type. Utility Towns, landfall triggers, extra land drops and land recursion. Pairs with every landfall card in the set and with outside staples like Azusa, Exploration and Crucible of Worlds.',
    test: any(T(/Town/), O(/\bTowns?\b|Landfall|play an additional land|lands? you control|land card/i)) },
  { id: 'tiered', kind: 'theme', name: 'Tiered & Modal Spells', edh: 'spellslinger',
    blurb: 'Tiered spells let you pay more for a bigger mode, and they scale with Vivi-style "cast a noncreature spell" payoffs.',
    test: O(/Tiered|Choose one|choose two|Choose one or more/i) },
  // ---------- spells / artifacts ----------
  { id: 'spellslinger', kind: 'theme', name: 'Spellslinger (Black/Red/Blue Mages)', edh: 'spellslinger',
    blurb: 'Instants and sorceries matter. Vivi, Shantotto, Tellah, Matoya and the Black Mages convert every spell into damage, counters or card draw. Outside staples: Young Pyromancer, Guttersnipe, Storm-Kiln Artist, Talrand.',
    test: any(T(/\b(Instant|Sorcery)\b/), O(/instant (or|and) sorcery|noncreature spell|instant or sorcery|copy (that|target) spell|cast your (first|second)|whenever you cast an?/i)) },
  { id: 'artifacts', kind: 'theme', name: 'Artifacts & Machinists', edh: 'artifacts',
    blurb: 'Airships, Magitek, Treasure and Edgar/Cid machinery. Payoffs count or sacrifice artifacts. Outside staples: Urza, Lord High Artificer (also in Through the Ages), Sai, Emry, Retrofitter Foundry.',
    test: any(T(/Artifact/), O(/\bartifacts?\b/i)) },
  { id: 'vehicles', kind: 'theme', name: 'Vehicles & Airships', edh: 'vehicles',
    blurb: 'Airships and Magitek Armor crewed by your party. Outside staples: Shorikai, Mechan Shieldmate, Greasefang, Mendicant Core Guidelight.',
    test: any(T(/Vehicle/), O(/\bcrew|Vehicles?\b|Airship/i)) },
  { id: 'treasure', kind: 'theme', name: 'Treasure & Gil', edh: 'treasure',
    blurb: 'Gil is Treasure. Treasure ramps, fuels artifact counts and feeds sacrifice. Locke, Tataru, Setzer and Vaan generate it. Outside: Dockside Extortionist, Smothering Tithe, Revel in Riches, Professional Face-Breaker.',
    test: O(/Treasure|Gil\b/i) },
  // ---------- creature strategies ----------
  { id: 'tokens', kind: 'theme', name: 'Tokens & Go-Wide', edh: 'tokens',
    blurb: 'Hero tokens from Job Select, Moogles, Chocobos and soldiers. Anthems and token doublers turn them into a win. Outside: Anointed Procession, Parallel Lives, Cathars\' Crusade, Craterhoof.',
    test: O(/create[^.]*token|tokens? you control|for each creature you control/i) },
  { id: 'counters', kind: 'theme', name: '+1/+1 Counters & Proliferate', edh: 'plus-1-plus-1-counters',
    blurb: 'Counters on your party, proliferate and counter doublers. Proliferate also advances Summon Sagas. Outside: Hardened Scales, Branching Evolution, Ozolith, Inexorable Tide.',
    test: O(/\+1\/\+1 counter|proliferate|counters? on/i) },
  { id: 'voltron', kind: 'theme', name: 'Voltron (Big Single Hero)', edh: 'voltron',
    blurb: 'Pump one hero, usually the commander, and win with commander damage. Wants protection, evasion and double strike. Outside: Sword of X and Y, Embercleave, Lightning Greaves, Puresteel Paladin.',
    test: O(/double strike|equipped creature|enchanted creature|gets \+[2-9]|commander damage/i) },
  { id: 'aggro', kind: 'theme', name: 'Attack Triggers & Combat', edh: 'aggro',
    blurb: 'Whenever-attacks payoffs, extra combats, haste. Outside: Aggravated Assault, Hellkite Charger, Fervor, Moraug.',
    test: O(/whenever [^.]*attacks|attacking|additional combat|deals combat damage|haste/i) },
  { id: 'blink', kind: 'theme', name: 'Blink & ETB', edh: 'blink',
    blurb: 'Enter-the-battlefield value and flicker effects. Re-flickering a Summon resets its chapters. Outside: Ephemerate, Conjurer\'s Closet, Panharmonicon, Brago.',
    test: O(/exile [^.]*then return|return (it|that card|them) to the battlefield|enters, |when [^.]* enters/i) },
  { id: 'lifegain', kind: 'theme', name: 'Lifegain (White Mages)', edh: 'lifegain',
    blurb: 'Curaga in card form. White Mages and healers with lifegain payoffs. Outside: Rhox Faithmender, Aetherflux Reservoir, Sanguine Bond, Well of Lost Dreams.',
    test: O(/gain[s]? \d* ?life|lifelink|gain life|you gained life/i) },
  { id: 'aristocrats', kind: 'theme', name: 'Sacrifice & Aristocrats', edh: 'aristocrats',
    blurb: 'Sacrifice outlets and death triggers. Sephiroth, Ardyn and the Turks drain on deaths. Outside: Blood Artist, Zulaport Cutthroat, Viscera Seer, Ashnod\'s Altar.',
    test: O(/sacrific|dies|put into a graveyard from the battlefield|creature you control dies/i) },
  { id: 'graveyard', kind: 'theme', name: 'Graveyard & Reanimation', edh: 'reanimator',
    blurb: 'Mill, surveil, flashback and returning things from the graveyard. Phoenix Down is the set\'s signature. Outside: Animate Dead, Entomb, Living Death, Reanimate.',
    test: O(/graveyard|Flashback|mill|surveil|return target [^.]*card/i) },
  { id: 'flying', kind: 'theme', name: 'Flyers & Dragoons', edh: 'flying',
    blurb: 'Evasive dragons, birds and airships. Outside: Kangee-style flier lords, Favorable Winds, Kykar.',
    test: O(/\bFlying\b/) },
  { id: 'control', kind: 'theme', name: 'Control & Stax', edh: 'control',
    blurb: 'Counterspells, taxes and board wipes. Time-magic villains like Ultimecia and Kefka. Outside: Cyclonic Rift, Rhystic Study (in FIC), Smothering Tithe.',
    test: O(/counter target|can't cast|can't attack|costs? \{\d\} more|each opponent can't|don't untap/i) },
  { id: 'draw-punish', kind: 'theme', name: 'Opponents Draw / Wheels', edh: 'wheels',
    blurb: 'Tataru Taru turns opponent draws into Treasure. Wheels and forced draws pair with punishers. Outside: Nekusar, Smothering Tithe, Notion Thief, Underworld Dreams.',
    test: O(/opponent (may )?draws?|each player draws|discard their hand|discards? (their|a) hand/i) },
  { id: 'big-mana', kind: 'theme', name: 'Big Mana & Ultimate Spells', edh: 'big-mana',
    blurb: 'X spells, 7+ drops and mana doublers. Ultima, Knights of the Round, Bahamut. Outside: Mana Reflection, Nyxbloom Ancient, Doubling Cube.',
    test: (c) => c.cmc >= 7 || /\{X\}/.test(c.mc) || /add (X|an amount of)|double the (amount of )?mana/i.test(c.o) },
  { id: 'extra-turns', kind: 'theme', name: 'Time Magic & Extra Turns', edh: 'extra-turns',
    blurb: 'Haste, Slow, Stop and Time Compression. Extra turns and phasing. Outside: Time Warp, Nexus of Fate, Temporal Manipulation.',
    test: O(/extra turn|phases? out|skip[s]? (your|their|that player's) (next )?(untap|turn|draw)/i) },
  { id: 'copy', kind: 'theme', name: 'Copy & Mimic', edh: 'clones',
    blurb: 'Gogo the Mime and friends copy spells and creatures. Outside: Spark Double, Helm of the Host, Twinflame, Reflections of Littjara.',
    test: O(/\bcopy\b|copies|becomes a copy/i) },
  { id: 'legends', kind: 'theme', name: 'Legends Matter (Party Assembly)', edh: 'legends',
    blurb: 'The FF sets are packed with legendary creatures. Payoffs that care about legends. Outside: Jodah (also in Through the Ages), Captain Sisay, Kethis, Mox Amber.',
    test: O(/legendary (creature|spell|permanent)|historic|legendary/i) },
  { id: 'enchantments', kind: 'theme', name: 'Enchantments', edh: 'enchantress',
    blurb: 'Sagas, Auras and enchantment payoffs. Summons count. Outside: Enchantress\'s Presence, Sythis, Sanctum Weaver, Setessan Champion.',
    test: any(T(/Enchantment/), O(/enchantments? you control|enchantment spell|\bAura/i)) },
  // ---------- tribes ----------
  { id: 'wizards', kind: 'theme', name: 'Wizards & Mages', edh: 'wizards', tribe: true,
    blurb: 'The set\'s biggest spellcasting tribe. Outside: Naru Meha, Patron Wizard, Kykar, Ascendant Evincar.',
    test: any(T(/Wizard|Warlock|Cleric|Shaman|Druid/), O(/Wizards?\b/)) },
  { id: 'humans', kind: 'theme', name: 'Humans', edh: 'humans', tribe: true,
    blurb: 'Over 150 FF creatures are Human. Outside: Champion of the Parish, Thalia\'s Lieutenant, Kindred Discovery.',
    test: any(T(/Human/), O(/Humans?\b/)) },
  { id: 'soldiers', kind: 'theme', name: 'Soldiers, Knights & Warriors', edh: 'knights', tribe: true,
    blurb: 'SOLDIER, Dragoons, Judges and Warriors of Light. Outside: Knight Exemplar, Inspiring Veteran, Valiant Veteran.',
    test: any(T(/Soldier|Knight|Warrior|Samurai|Mercenary/), O(/Soldiers?|Knights?|Warriors?/)) },
  { id: 'moogles', kind: 'theme', name: 'Moogles & Chocobos (Critters)', edh: 'birds', tribe: true,
    blurb: 'Moogles, Chocobos (Birds) and other mascots. Kupo.',
    test: any(T(/Moogle|Bird|Chocobo/), O(/Moogle|Chocobo|Birds?\b/)) },
  { id: 'dragons', kind: 'theme', name: 'Dragons & Avatars', edh: 'dragons', tribe: true,
    blurb: 'Bahamut, Shinryu and the Primals. Outside: Dragon Tempest, Miirym, The Ur-Dragon.',
    test: any(T(/Dragon|Avatar/), O(/Dragons?\b|Avatars?\b/)) },
  // ---------- roles ----------
  { id: 'ramp', kind: 'role', name: 'Ramp', edh: 'ramp',
    blurb: 'Mana rocks, land search and mana creatures. Aim for about 10.',
    test: (c) => !/\bLand\b/.test(c.t.split(' // ')[0]) && /add \{|add (one|two|three) mana|add mana|search your library for [^.]*land|Treasure|put [^.]*land card[^.]*onto the battlefield/i.test(c.o) },
  { id: 'draw', kind: 'role', name: 'Card Draw', edh: 'card-draw',
    blurb: 'Draw and card advantage. Aim for about 10.',
    test: O(/draws? (a|two|three|X|that many|cards)|draw cards?|investigate|exile the top [^.]*you may (play|cast)/i) },
  { id: 'removal', kind: 'role', name: 'Spot Removal', edh: 'removal',
    blurb: 'Answers to single threats. Aim for 8 to 10.',
    test: notLand(O(/(destroy|exile) (target|up to one target|another target)|deals? \d+ damage to (target|any target|up to)|target creature gets -|return target (nonland )?permanent to its owner's hand|fights?/i)) },
  { id: 'wipe', kind: 'role', name: 'Board Wipes', edh: 'board-wipes',
    blurb: 'Reset buttons. Run 2 to 4.',
    test: O(/(destroy|exile) (all|each) (other )?(creatures|nonland|permanents|artifacts|enchantments)|all creatures get -|deals? \d+ damage to each creature|return all/i) },
  { id: 'tutor', kind: 'role', name: 'Tutors', edh: 'tutors',
    blurb: 'Find a specific card. Makes decks consistent.',
    test: O(/search your library for (a|an|up to)? ?(?!basic|[^.]*land)/i) },
  { id: 'protection', kind: 'role', name: 'Protection', edh: 'protection',
    blurb: 'Keep your commander alive: hexproof, indestructible and counters for removal.',
    test: O(/hexproof|indestructible|protection from|phase out|ward|can't be countered/i) },
  { id: 'counterspell', kind: 'role', name: 'Counterspells', edh: 'counterspells',
    blurb: 'Stop spells on the stack.',
    test: O(/counter target (spell|activated|triggered|noncreature|creature)/i) },
];

export const ROLE_TARGETS = { ramp: 10, draw: 10, removal: 9, wipe: 3, protection: 3 };

export function tagCard(c) {
  return SYNERGIES.filter((s) => {
    try { return s.test(c); } catch { return false; }
  }).map((s) => s.id);
}

// Scryfall queries for finding the same synergy OUTSIDE the Final Fantasy sets.
export const SCRYFALL = {
  equipment: 't:equipment', summons: 't:saga OR o:"lore counter"', towns: 'o:landfall OR o:"additional land"',
  tiered: 'o:"choose one or more" OR o:"choose two"', spellslinger: 'o:"instant or sorcery spell"', artifacts: 'o:"artifact you control" OR o:"artifacts you control"',
  vehicles: 'o:vehicle OR t:vehicle', treasure: 'o:treasure', tokens: 'o:"create" o:token otag:synergy-token',
  counters: 'o:"+1/+1 counter" OR o:proliferate', voltron: 'otag:voltron OR o:"double strike"', aggro: 'o:"whenever" o:attacks',
  blink: 'otag:blink OR otag:flicker', lifegain: 'o:"whenever you gain life"', aristocrats: 'otag:sacrifice-outlet OR otag:death-trigger',
  graveyard: 'otag:reanimate OR otag:self-mill', flying: 'o:"creatures you control" o:flying', control: 'otag:tax OR otag:counterspell',
  'draw-punish': 'otag:wheel OR o:"opponent draws"', 'big-mana': 'otag:mana-doubler OR otag:ramp cmc>=5', 'extra-turns': 'otag:extra-turn',
  copy: 'otag:copy-spell OR otag:clone', legends: 'o:"legendary spell" OR o:historic', enchantments: 'otag:enchantress',
  wizards: 't:wizard OR o:wizard', humans: 'o:human t:creature', soldiers: 'o:soldier OR o:knight OR o:warrior', moogles: 'o:bird OR t:bird',
  dragons: 'o:dragon', ramp: 'otag:ramp', draw: 'otag:card-advantage', removal: 'otag:removal', wipe: 'otag:sweeper', tutor: 'otag:tutor',
  protection: 'otag:protects-creature OR otag:gives-hexproof', counterspell: 'otag:counterspell',
};
