# Sources

## Chapter 1: The Island

The main source is the class reading **The Island** (Grade 8 Social Studies, *The French*), pages 1–4, which the
students already have. Every question rewords one of its ideas.

The teacher said facts from beyond the reading are welcome (2026-11-18). These are the ones used, and where they
come from:

| Fact | Where it is used | Source |
|---|---|---|
| In the spring of 1605 the Passamaquoddy came back from their winter camps to the shores of the island, and with their help the remaining French got healthier | `neighbours` stop (intro, question 2), calendar May 1605, the canoes on the island in May | NPS, Saint Croix Island "History & Culture" (nps.gov/sacr/learn/historyculture) |
| Cannon in two places: on a little islet off the south end (C) and on a platform at the north end (D) | both batteries; the island stop's cannon question | Champlain's map of the island (1613); NPS also describes the fortified islet |
| The island and the nearby mainland were cleared | no trees on the island | NPS, "Saint Croix Island Settlement" |
| Snow from October 6, 1604; ice in the river from early December | the calendar (no question asks for these months since 2026-11-18) | Champlain's account, as summarised by NPS ("snow began early") |
| Spring came in May and the sick recovered | calendar May 1605 | NPS, "Saint Croix Island Settlement" |
| A supply ship arrived on June 15, 1605 | calendar June 1605 | NPS, "Saint Croix Island Settlement" |
| In summer 1605 de Mons explored south with a guide named Panounias | calendar July 1605 | NPS, "Saint Croix Island Settlement" |
| The habitation, building by building: A de Mons's house, B the public house, C the storehouse, D the Swiss, E the forge, F the carpenters, G the well, H the bake oven, I the kitchen, L M X gardens, N the square with a tree, O the palisade, P Q R T lodgings, V the priest | the 3D habitation | Champlain's plan of the habitation (1613). The University of Maine notes the plan may be tidier than what was built. |
| The island: A habitation, B gardens, E cemetery, F chapel, G rocky shoals, H a small islet; on the mainland I the water mill de Mons began, L the charcoal place, M and N gardens west and east | the island and both shores | Champlain's map of the island (1613), fitted to the real outline by `scripts/champlain-fit.mjs` |
| "Rivière des Etechemins" (P on the map): the Etechemin were ancestors of today's Passamaquoddy | the map viewer's note | The Canadian Encyclopedia |
| Port Royal's habitation stood on the Annapolis Basin, at about 44.71° N, 65.61° W | the Port Royal markers on the two map questions | Parks Canada, Port-Royal National Historic Site |

**Removed 2026-11-18 (couldn't be proven):** the chapter used to say that in March 1605 Peskotomuhkati canoes brought
fresh meat to the island and traded it for bread. No page we could read backs the month or the meat: the NPS
"Saint Croix Island Settlement" page puts the meat-for-bread trade at Port Royal the next winter (which the `leaving`
stop still teaches, with the Mi'kmaq), and NPS "History & Culture" says only that the Passamaquoddy returned in the
spring of 1605 and helped. The Canadian Encyclopedia article and the NPS timeline once cited for it could not be
read. The teacher's rule: if we can't prove it, it goes. Bring the March visit back only with Champlain's own words.

**Confirmed 2026-11-19 in Champlain's *Voyages* (1613), page 52:** snow from October 6, 1604; ice in the river from
December 3. Still open: whether the March 1605 visitors are best called Passamaquoddy or Etchemin. Champlain only
says "some savages" (page 57; see below).

**Not sourced, on purpose:** the month-by-month counts of sick and dead men on the calendar card. Only two numbers
are known (79 men at the start, 35 dead by spring), so the card shows dots growing through the winter and only
states numbers at the start and once spring comes. The families' positions on the Peskotomuhkati side are the
seasonal round in general terms, not a record of particular families.

The Peskotomuhkati summer camp on the west shore is a representative spot, not a known site.

## Champlain's two maps

Both come from Champlain's *Les Voyages* (1613) and are in the public domain. The copies in `public/maps/` are the
ones the teacher uses in class (2026-11-18): the island map is the Gallica scan (Source gallica.bnf.fr / BnF) with
the class's A–F / 1–4 grid drawn on it; the plan of the habitation is a scan from the same book.

How they were used:

- **The island's shape** (2026-11-18, round 3) comes from two outlines, checked against Champlain's map and the
  teacher's photos of the island at mid and low tide (an aerial photo shows the same at another angle):
  - the mid-tide shore, traced from air photos (Esri World Imagery; Esri allows tracing from it) into
    `data/island-trace.png`, 1 m a pixel: the long narrow island, the sand spit at the south end, and the two little
    islets the spit runs toward;
  - OSM's coastline for the island, which is drawn at about low water: it takes in the rock aprons and the rock
    ledge south-east of the island.
  From the teacher: at high tide you cannot walk to the two little islets; at low tide you can walk out to the big
  rock ledge. The ground is set so the game's tide does the same (spit crest +1.5 m, ledge top about +1.9 m, low-water
  line -1.9 m; the water runs ±2.2 m). The island's height (about 13 m on top) follows the elevation tiles.
- **The island map** has north to the right (the fleur-de-lis on its compass) and west at the top. Fitted onto the
  mid-tide outline from two points (the north tip and the south end of the main body), his island is about 40%
  bigger than his own toise bar says (0.46 m a pixel by the fit, 0.64 m by the bar). Fitted onto the low-water
  outline the two agreed (0.68). So he may have drawn the island at low water, or the island may have lost ground
  since; we don't know which. His north is turned about 30 degrees from true north.
- His river is drawn far narrower than it is, so the mainland sites (I, L, M, N) are placed on the real shores in the
  directions he shows. The water mill (I) sits at the mouth of Beaver Brook, the stream on that shore.
- **C, the cannon islet:** his C sits on the sand running south to a line of rocks. It is placed on the little islet
  the sand spit runs to (the south-west one), which is cut off at high tide.
- **The habitation's place:** the real north end is only 30-60 m across, narrower than Champlain draws it, so the
  compound (about 65 by 78 m at 0.1 m a plan pixel) sits just south of it, where the island is about 110 m wide.
  The kitchen (I), which he draws on the bank by the water, comes a little nearer the houses to stay on the bank.
  The cemetery (E), gardens (B) and chapel (F) follow his map south of the houses: E toward the west shore, B toward
  the east, F south of both.
- **The plan's gardens L, M and X** (2026-11-19) are moved off the banks. The real island is narrower than the plan,
  so at the plan's spots M ran down the west bank into the river and L down the east bank. M now stands with the
  island's gardens (B) on the flat ground south of the houses, L is smaller and sits on the flat east of the
  lodgings, and X is a little smaller. A judgment call, not a source: no garden may sit on more than about 1.3 m of
  slope.
- **The storehouse (C)** (2026-11-19) stands inland beside the Swiss quarters (D), facing the square. At the
  plan's spot it hung over the west bank on 10 m of slope. A judgment call, not a source.
- **The kitchen (I)** (2026-11-19) stands on the flat top of the island north of the garden by the bake oven (H).
  Champlain drew it on the bank by the water; on the real island that spot is a beach the tide covers. A judgment
  call, not a source. The same day the boards at the landing and the "Frames from France" scene moved up to the top
  of the bank, and the spring 1605 canoes were drawn up to the top of the tide: nothing that stands on the ground
  sits where the tide comes in.
- **The batteries (C and D on the island map)** face out over the river: D north, up the river, C south, down it.
  Which way the guns pointed is not recorded; this is the plain reading of a battery at each end.
- **H, Little Dochet Island:** OSM has only its name, so it is raised from the elevation tiles.
- **The plan's orientation** is not stated. It is drawn with its top to the west, like the island map: then its
  gardens fall on the south side as the island map shows (B), and its kitchen (I) sits on the bank.
- **The well (G):** the plan shows one. The reading says the fresh water was on the shores, so no answer says there
  was no water on the island; the well is a good discussion point.

## Map data

- Ground: AWS Terrain Tiles (Terrarium), zoom 14, downloaded 2026-11-18 into `data/raw/terrarium/`.
- Coastline, islets and place names: © OpenStreetMap contributors (ODbL), Overpass, 2026-11-18, `data/raw/osm.json`.
- The river bed is made up: OSM has no depths. Flats come out at low tide, then a channel.
- The map card uses Natural Earth (public domain), from `src/map-data.js` (copied from the Open Path).

## Models

The birch canoe, wigwam, fish rack, shore rocks, driftwood, paddle and porpoise models were copied from the Open
Path (`wabanaki-wampum-review/public/models`) on 2026-11-18. Everything French (ship, shallop, buildings,
palisade, gardens, cannon, trade goods) is a procedural stand-in in `src/french.js`.

## Free roam: building cards and scenes (`src/stories.js`, 2026-11-18)

In free roam, students click a building for a short card, or click people to watch a little scene with speech
bubbles. **The words people say are made up; the facts under them are not.** Each card and scene names its source
in the game. Short names:

| Short name | Source |
|---|---|
| PLAN | Champlain's plan of the habitation (1613), letters as labelled by Parks Canada, "A French Colony in Acadie" (parks.canada.ca/lhn-nhs/nb/stcroix/culture/colonie-colony) |
| MAP | Champlain's map of the island (1613), as labelled by Parks Canada, "A Place to Settle" (parks.canada.ca/lhn-nhs/nb/stcroix/culture/etablir-settle) |
| NPS | National Park Service, "Saint Croix Island Settlement" (nps.gov/articles/000/saint-croix-island-settlement.htm) |
| NPSH | National Park Service, "Saint Croix Island: Historical Context" (nps.gov/articles/000/saint-croix-island-historical-context.htm) |
| PC | Parks Canada, Saint Croix Island International Historic Site, "Culture and history" pages (colony, settle, winter) |
| READ | the class reading, *The Island* |

New facts these add:

| Fact | Where | Source |
|---|---|---|
| The men first made a little islet ready to defend "in a very short time," though the mosquitoes gave them "great annoyance" (Champlain, quoted) | scene "Mosquitoes!", the south battery card | NPS |
| Some buildings came from France as ready-made frames | scene "Frames from France", carpenters card | PC (colony) |
| Grinding wheat with the hand mill "gave much trouble and labour ... a painful task" (Champlain, as Parks Canada gives it) | scene "The hand mill", oven card | PC (colony) |
| Champlain mapped the inlets and harbours of the coast in summer 1604, back around the end of September | scene "Champlain's maps", his house card | NPS |
| At low tide, plenty of shellfish around the settlement: clams, mussels, sea urchins, snails (Champlain) | scene "Low tide" | PC (settle) |
| The Passamaquoddy hunted seal and porpoise, fished, made maple sugar; their name for the island is thought to be Muttoneguis | scene "Fish drying in the sun", camp card | NPSH |
| The cider froze and was given out by the pound; the men drank Spanish wine and melted snow | scenes "Cider by the pound", "Snow for water"; storehouse and well cards | NPS |
| The river filled with ice cakes; nobody could cross; a shortage of drinking water and firewood | scenes "The ice", "Snow for water"; woodpile card | NPS |
| The 79 who wintered included noblemen, artisans, labourers, Catholic and Protestant clerics, surgeons and soldiers | Swiss quarters card | PC (colony) |
| A Catholic priest and a Protestant minister; a sizeable number of Huguenots | priest's house card | NPS |
| Five ships; left France in March 1604; Passamaquoddy Bay at the end of June | ship card | NPS |
| Burials studied by archaeologists: men of about 17 to 45 | cemetery card | PC (winter) |

Champlain's own words above are as the NPS and Parks Canada pages print them, translated from the 1613 French.

Project Gutenberg's English *Voyages* (Otis translation) could not be reached on 2026-11-18; check the exact
wording there before quoting him anywhere else.

Not acted out, on purpose: the sickness and the deaths. The cemetery card says it plainly; no scene shows it.

## The island's small things (`src/island-detail.js`, 2026-11-19)

Scenery, not facts the game teaches. Two rest on sources above:

| What | Source |
|---|---|
| Tree stumps across the island's open ground: the island was cleared | NPS (table above, "cleared") |
| The woodpiles behind the houses shrink through the winter: a shortage of firewood | NPS |

The rest is ordinary scenery of the time and place, with no claim behind it: the carpenters' work yard north of the
square, barrels by the storehouse, benches by some doors, a wheelbarrow by the gardens, long grass on
the banks, driftwood and a line of dried rockweed at high water, gulls, snowdrifts against the houses and paths
trodden through the snow. In free roam the shallop lies on the beach below the landing, and in summer a
Peskotomuhkati (Passamaquoddy) canoe goes up and down the channel, as the traders' canoe does on the first stop.

## Sources students can open (`src/sources.js`, 2026-11-19)

The **Sources** button (top bar, roam bar), the **Source** button beside Next once a question is answered, and the
chips under every free-roam card open a viewer (`src/source-viewer.js`): Champlain's printed page beside the same words
in today's English, the 1878 English translation, and his French.

| What | Where it comes from |
|---|---|
| Page images (`public/sources/champlain-1613-*.webp`) | Champlain, *Les Voyages du sieur de Champlain* (Paris, 1613), McGill University Library copy (Lande collection), scanned for the Internet Archive: archive.org/details/McGillLibrary-rbsc_lande_00116_c2-19950. Public domain. Resized to 1300 px wide (the island map 2000). |
| French text | C.-H. Laverdière, *Œuvres de Champlain* (Quebec, 1870), Project Gutenberg #17258. Laverdière kept the 1613 spelling but prints v for u and adds some accents; the viewer says so. |
| English text | C. P. Otis, *Voyages of Samuel de Champlain*, vol. 2 (Prince Society, Boston, 1878), Project Gutenberg #6749. Public domain. One OCR slip fixed ("good foil" → "good soil"). |
| "In today's words" | Ours, written for Grade 8. Each says only what its passage says. |
| NPS excerpts | Quoted word for word from the three NPS pages in the free-roam table above (public domain). |
| Parks Canada excerpts | "A French Colony in Acadie" and "A Winter of Despair", quoted briefly with credit. |

The gold bands on each page (`marks`, percent of page height) were measured by eye from the scans. Champlain's
account of the surgeons' examinations (pages 54–55) is left out on purpose, like everything about the sickness.

Things the 1613 text turned up, **not yet acted on** (the teacher's call):

- **The March 1605 visit is in Champlain** (page 57): "In the month of March following, some savages came and gave us
  a portion of their game in exchange for bread and other things which we gave them." This is the visit that was cut
  on 2026-11-18 for want of Champlain's own words. He does not name the people.
- **Port Royal's first winter (1605–06):** Champlain (page 101) says 12 of 45 died; NPS says five. The `leaving`
  stop's question says five. The viewer shows both, with a "sources can disagree" note on Champlain's page.
- Champlain says the island's gardens failed (only sand, burned by the sun) while the mainland's grew well (page 37).
- Parks Canada quotes a December 1605 statement by de Mons that René Noël, Sieur de Bourgioly, died of scurvy on the
  island on March 31, 1605. Champlain's plan names a "la Motte Bourioli" in house T; whether they are the same man is
  not established.
- Otis translates the plan's "Logement des suisses" (D) as "Dwelling of the guard"; the viewer notes Champlain's word.

## Chapter 2 · The Upheaval

The eight stops follow the four narrative pages of the class reading. The two excerpts at the Philadelphia letter stop are from page 3 of that reading.

| Student source | Original and scan | What students can establish |
|---|---|---|
| How water leaves the marsh | Dièreville, *Relation du voyage du Port Royal de l’Acadie*, Pierre Humbert, Amsterdam, 1710, [printed page 77](https://archive.org/details/cihm_12735/page/n101/mode/1up). CIHM 12735. The account first appeared at Rouen in 1708. | Timber and packed clay closed a tidal inlet. A sluice let marsh water leave at low tide and excluded seawater. The flap in the teaching diagram follows the reading’s cutaway. |
| Who did the work? | Same edition, bottom of page 77 and [top of page 78](https://archive.org/details/cihm_12735/page/n102/mode/1up). | Dièreville describes several owners sharing labour and an individual paying or repaying helpers. His second-year harvest is a local observation. |
| A town planned beside the marsh | Charles Morris, *Plan of the Town of Horton*, 1760. Reproduction in the [Grand Pré management plan, figure 10](https://www.nominationgrandpre.ca/Dossier/2A%20-%20management%20plan%20landscape%20of%20GP.pdf#page=30). Map attribution in the [nomination inventory, volume 8, map 6](https://www.nominationgrandpre.ca/Dossier/UNESCO%20dossier%20english%20chapter%207.pdf). | The plan shows the river bend and proposed town lots after 1755. The class reading supplies the account of the breach, repairs and grants to settlers. |

### Chapter 2 rebuilt (2026-12-06)

The chapter now has twelve stops, one per section of the reading (plan: `docs/UPHEAVAL_PLAN.md`). Every fact in the
stops, the scene and the dike mission is the reading's, except the sources below. The marsh village, its layout,
the ships, the soldiers' look and the New Brunswick cove are illustration, not mapped from a real place.

| Student source | Original and scan | What students can establish |
|---|---|---|
| The order in the church | *Journal of Colonel John Winslow*, in *Collections of the Nova Scotia Historical Society*, vol. 3 (Halifax, 1883), [page 94](https://archive.org/details/collectionsofnov03nova/page/94/mode/1up) and [page 95](https://archive.org/details/collectionsofnov03nova/page/95/mode/1up). Internet Archive copy, public domain. | 418 men came at three in the afternoon on 5 September 1755; lands and livestock forfeited; "removed from this his Province"; "whole Familys Shall go in the Same Vessel"; then declared the King's prisoners. Page 94 also says 4 September was "A Fine Day and the Inhabitants Very Busy about their Harvest" (not used yet). |
| The order, painted | C. W. Jefferys, *Reading the Order of Expulsion to the Acadians in the Parish Church at Grand Pré*. Library and Archives Canada 1972-26-768; [Wikimedia Commons copy](https://commons.wikimedia.org/wiki/File:Deportation_of_Acadians_order,_painting_by_Jefferys.jpg), public domain. | **Date conflict:** the class reading says 1923 ("168 years later"), but Commons credits the picture to *Chronicles of Canada*, vol. 9 (1916). The app says "more than 150 years later" and "1900s", which is true either way. Teacher's call whether to correct the reading. |
| France's fortress | *A View of Louisburg in North America, taken near the Light House when that City was besieged in 1758*, drawn on the spot by Capt. Charles Ince, engraved by P. Canot, published 1762. Yale Center for British Art; [Commons copy](https://commons.wikimedia.org/wiki/File:A_View_of_Louisburg_in_North_America,_taken_near_the_Light_House_when_that_City_was_besieged_in_1758_(Yale).tif), public domain. | Drawn at the siege by a British officer, so primary for what it shows. |

**Not found yet:** the printed original of the Acadians' letter to the King from Philadelphia (the reading's quote,
"Parents were separated from children..."). Searches did not find a scan with that wording, so the app quotes it
from the reading and gives it no source card. If the teacher knows where the reading took it from, add it as `up-letter`.

The Acadian flag's colours (blue, white, red, gold star in the blue) and "Mary, Star of the Sea" are the reading's
(page 4). The tintamarre sound is made in the browser (marsh.js `tintamarre`): pots and horns, no recording.
