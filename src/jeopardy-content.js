// Class Jeopardy boards, one per chapter (docs/JEOPARDY_PLAN.md).
// Each board: 6 categories × 5 clues, values 100-500. A clue: { clue, answer, scene? }.
// `scene` makes it a picture clue: the camera flies to that stop's view in the chapter's own world
// (scene.js VIEWS for the island, marsh.js marshViews for the upheaval). `month` / `year` override the stop's own.
// Every fact beyond the reading needs a line in docs/SOURCES.md and a comment here, as in content.js.
//
// Both boards written 2026-12-09. The teacher reads every board before it ships. A new board can set
// `placeholder: true` while it is being written: the setup screen then warns that the clues are not real yet.

export const VALUES = [100, 200, 300, 400, 500];

export const BOARDS = {
  // Chapter 1, The Island. Every clue rewords a fact the chapter already teaches: the stop it comes from is named in
  // each category's comment (content.js), or the free-roam card (stories.js INFO). Sources: docs/SOURCES.md, Chapter 1.
  // Hard history (the winter deaths) is asked plainly, as fact and cause. Plain answers; `answer` lists what to accept.
  island: {
    title: 'The Island',
    chapter: 'Chapter 1',
    categories: [
      {
        name: 'Why They Came', // stop `trade`
        clues: [
          { clue: 'French fishermen crossed the ocean to this coast every summer to catch this fish.', answer: 'Cod' },
          { clue: 'Look beside the ship. Beaver furs are traded for kettles, axes, knives and cloth. What is this trade called?', answer: 'The fur trade', scene: { stop: 'trade' } },
          { clue: 'Why was salted, dried cod worth so much back in France? Give one reason.', answer: 'It kept for months without going bad. Or: on the many religious fast days, people ate fish instead of meat.' },
          { clue: 'Europe’s beavers were almost all hunted out. What were beaver furs made into?', answer: 'Felt hats (beaver-felt hats were in fashion)' },
          { clue: 'The King of France promised de Mons control of the fur trade if the colony worked. Why was that such a big prize?', answer: 'Whoever controlled the beaver trade could get rich.' },
        ],
      },
      {
        name: 'Starting a Colony', // stop `plan`; quiz Part A 2 and 7
        clues: [
          { clue: 'This mapmaker came with de Mons and wrote down almost everything that happened.', answer: 'Samuel de Champlain' },
          { clue: 'This French nobleman led the colony on St. Croix Island.', answer: 'Pierre Dugua, Sieur de Mons (accept de Mons)' },
          { clue: 'A settlement where people from another country live all year, still ruled by their home country.', answer: 'A colony' },
          { clue: 'At first, most French people on this coast planned to go home. Who came later and stayed?', answer: 'French families. They built farms and villages and stayed.' },
          { clue: 'Why do we know so much about what happened on St. Croix Island?', answer: 'Champlain wrote it all down and drew maps of it (printed in 1613).' },
        ],
      },
      {
        name: 'The Island', // stops `plan`, `island`
        clues: [
          { clue: 'In what year did de Mons choose a small island in the St. Croix River for his colony?', answer: '1604' },
          { clue: 'Name the small island where the French spent the winter of 1604–05.', answer: 'St. Croix Island' },
          { clue: 'Water all around. In June this island looked like a smart choice. Give one reason.', answer: 'It was easy to defend. Or: it was close to the sea for the ships.', scene: { stop: 'island' } },
          { clue: 'Champlain’s map shows cannon in two places. Name one.', answer: 'On a little islet off the south end. Or: on a platform at the north end.' },
          { clue: 'The island was a smart choice in summer. Why was it a trap in winter?', answer: 'Ice in the river cut the men off from the firewood and fresh water on the shores.' },
        ],
      },
      {
        name: 'The Winter', // stops `winter`, `sickness`
        clues: [
          { clue: 'Gums swelled, teeth came loose, legs swelled. Today we call this sickness by what name?', answer: 'Scurvy' },
          { clue: 'Look at the river. Why couldn’t the men row to the shore for firewood and water?', answer: 'Ice. The tide pushed it up and down the river twice a day, and no boat could get through.', scene: { stop: 'winter', month: 8 } },
          { clue: 'Cut off from the shore, the men melted this to drink.', answer: 'Snow' },
          { clue: '79 men spent the winter on the island. How many of them died?', answer: '35 (almost half)' },
          { clue: 'Scurvy comes from going months without fresh food. Why didn’t the men have any?', answer: 'They lived on salted, stored food from France, and the ice cut them off from the shore.' },
        ],
      },
      {
        name: 'The Passamaquoddy', // stop `neighbours` (NPS, History & Culture); quiz Part B 13
        clues: [
          { clue: 'These people lived around the St. Croix River for thousands of years before the French came.', answer: 'The Passamaquoddy (Peskotomuhkati)' },
          { clue: 'Look at the shore. It is spring 1605, and Passamaquoddy families are back. Where had they spent the winter?', answer: 'Inland, in sheltered winter camps', scene: { stop: 'neighbours' } },
          { clue: 'Passamaquoddy families moved with the seasons. What did they move to be near?', answer: 'Food, shelter and firewood' }, // quiz key 13
          { clue: 'All winter the French ate salted food from barrels. What did Passamaquoddy families eat?', answer: 'Fresh meat. They hunted all winter.' },
          { clue: 'Why did so many Frenchmen die, when the people who lived here got through the same winter?', answer: 'The French brought what worked in France (stored food, a fort on an island), and it did not work here. Peskotomuhkati families moved to where the firewood, shelter and fresh food were.' },
        ],
      },
      {
        name: 'Port Royal and Acadie', // stops `leaving`, `acadie`
        clues: [
          { clue: 'The French name for the whole region around the Bay of Fundy.', answer: 'Acadie (Acadia)' },
          { clue: 'August 1605. The French are loading their ships. What did they do with their buildings?', answer: 'Took them apart board by board and took the boards with them. Only the stone footings stayed.', scene: { stop: 'leaving' } },
          { clue: 'The French sailed across the Bay of Fundy to a sheltered harbour. What did they name it?', answer: 'Port Royal' },
          { clue: 'At Port Royal the next winter, five men died instead of 35. Name one thing that helped.', answer: 'A milder winter. Or: the Mi’kmaq traded them fresh meat for French bread.' },
          { clue: 'What made someone Acadian instead of French?', answer: 'Their children grew up never seeing France. Acadie was their only home, and over time they stopped thinking of themselves as French.' },
        ],
      },
    ],
  },
  // Chapter 2, The Upheaval. Every clue rewords a fact the chapter already teaches (upheaval-content.js; the stop is
  // named in each category's comment). Sources: docs/SOURCES.md, Chapter 2. 1755 is asked plainly, as fact and cause.
  // 2026-12-09: clues the class didn't cover were swapped for ones on the teacher's "Acadie and Sources Quiz".
  upheaval: {
    title: 'The Upheaval',
    chapter: 'Chapter 2',
    categories: [
      {
        name: 'Farming the Marsh', // stops `tide`, `forest`
        clues: [
          { clue: 'Acadian families built these walls of earth and sod to hold back the Fundy tide.', answer: 'Dikes' },
          { clue: 'Look at the dike. A wooden pipe runs through it, with a flap on the sea side. What is it called?', answer: 'An aboiteau', scene: { stop: 'tide' } },
          { clue: 'When does the aboiteau’s flap open?', answer: 'When the tide goes out and the sea drops below the ditch. The rising sea pushes it shut.' },
          { clue: 'Behind a new dike, the marsh was too salty for crops. What washed the salt out over a few years?', answer: 'The rain' },
          { clue: 'Why did families farm the marsh instead of clearing the forest? Give two reasons.', answer: 'Any two: clearing by hand was slow and the stumps took years to rot; the tide left rich mud; some families knew how to drain marshes in France; leaving the forest to their Mi’kmaw neighbours helped keep the peace.' },
        ],
      },
      {
        name: 'Acadian Life', // stops `village`, `born` (Dièreville, 1708)
        clues: [
          { clue: 'A dike was too big a job for one family. Who built it?', answer: 'The whole village, together' },
          { clue: 'Look at this village. What was the main job of most Acadian families?', answer: 'Farming (the marsh, behind the dikes)', scene: { stop: 'village' } },
          { clue: 'The Mi’kmaq were the Acadians’ neighbours. Name one other thing they were to the Acadians.', answer: 'Any one: allies, trading partners, friends, sometimes family' }, // quiz key 16
          { clue: 'The reading says these families “owed almost nothing to anyone.” What does that mean?', answer: 'They grew or made almost everything they needed.' },
          { clue: 'Why did the Acadians stop thinking of themselves as French? Give two reasons.', answer: 'Any two: they were born here; they had never seen France; this was their only home; their families had been here for generations; the Mi’kmaq were their neighbours and sometimes family.' }, // quiz Part B 16
        ],
      },
      {
        name: 'Stuck in the Middle', // stops `rulers`, `middle`
        clues: [
          { clue: 'In 1713, after a war in Europe, France handed Acadie to this country.', answer: 'Britain' },
          { clue: 'This word means not taking either side in a war.', answer: 'Neutral' },
          { clue: '1713. Look at the farm. France has just handed Acadie to Britain. What changed for this family?', answer: 'Who ruled them: Britain, not France. Life went on much the same.', scene: { stop: 'rulers' } },
          { clue: 'The Acadians promised to obey the British king. What would they NOT promise to do?', answer: 'Carry weapons or fight in a war' },
          { clue: 'Why wouldn’t the Acadians promise to fight for Britain? Give one reason.', answer: 'Any one: they had cousins in French Cape Breton; their Mi’kmaw neighbours were on France’s side; French soldiers (at Louisbourg) and Mi’kmaw warriors could attack them if they took Britain’s side.' },
        ],
      },
      {
        name: '1755', // stops `church`, `ships`
        clues: [
          { clue: 'In 1755, the Acadians were loaded onto these and sent away.', answer: 'Ships' },
          { clue: 'Grand-Pré, autumn 1755. Soldiers loaded families onto the ships. From the decks, what did the Acadians watch happen to their homes?', answer: 'Soldiers burned their houses and barns.' },
          { clue: 'Grand-Pré, 5 September 1755. In this church, John Winslow read an order to 418 men and boys. What did it say?', answer: 'The Acadians would be removed from the province.', scene: { stop: 'church' } },
          { clue: 'More than 10,000 Acadians were sent away over nine years. What do Acadians call it?', answer: 'Le Grand Dérangement (the Great Upheaval)' },
          { clue: 'Winslow promised whole families would go on the same ship. What really happened, and how do we know?', answer: 'Many families were split up. The Acadians’ own letter to the King says so.' },
        ],
      },
      {
        name: 'How Do We Know?', // stop `howknow`
        clues: [
          { clue: 'A source made by someone who was there, at the time, is called this.', answer: 'A primary source' },
          { clue: 'A letter to the King, written by Acadians who had been sent to Philadelphia. Primary or secondary?', answer: 'Primary. The people who wrote it were there.' }, // quiz Part C 18e
          { clue: 'C. W. Jefferys painted the church scene more than 150 years later. Primary or secondary? Why?', answer: 'Secondary. He wasn’t there.' },
          { clue: 'This class reading: primary or secondary?', answer: 'Secondary. It was written long after.' },
          { clue: 'Why do we have so few Acadian words from 1755?', answer: 'Most Acadians could not read or write. They passed their story down by telling it, parent to child.' },
        ],
      },
      {
        name: 'Starting Over', // stops `farm`, `home`, `still`
        clues: [
          { clue: 'On this day every year, Acadian towns make as much noise as they can.', answer: '15 August (National Acadian Day)' },
          { clue: 'While the Acadians were gone, Britain gave their farms to settlers from where?', answer: 'New England' },
          { clue: '1759. A storm broke through the dike. The newcomers didn’t know how to fix it. Who was brought in to do it?', answer: 'Acadian prisoners (they had built the dikes)', scene: { stop: 'farm' } },
          { clue: 'What is all that noise on 15 August saying?', answer: '“We are still here.”' }, // quiz Part A 12
          { clue: 'The Acadians lost their land. What did they keep that shows they are still here?', answer: 'Their language, their church and each other. About one in three New Brunswickers speaks French today.' },
        ],
      },
    ],
  },
};
