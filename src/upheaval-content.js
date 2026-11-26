const right = text => ({ text, correct: true });
const other = (text, why) => ({ text, why });

const readings = [
  {
    title: 'A field below the tide', place: 'Port Royal · Around 1700 · Reading p. 1',
    story: 'A dike stands between the salt marsh and the sea. Rain still falls behind the wall. Move the tide and watch the flap at the sea end of the drain.',
    exhibit: 'tide', sources: ['up-sluice'],
    task: { type: 'choice', prompt: 'When can rainwater leave through the aboiteau?',
      options: [right('When the sea falls below the water in the ditch'), other('When high tide pushes against the flap', 'At high tide the sea presses the flap shut.'), other('Only when someone lifts the flap', 'Look at what moves the flap as the tide falls.')],
      explain: 'The difference in water levels does the work. The flap opens towards the sea.' },
  },
  {
    title: 'Who built the fields?', place: 'Bay of Fundy · Reading p. 1', exhibit: 'book', sources: ['up-work'],
    story: 'Families raised wheat and peas on the marsh. Its open ground and rich mud made the long job of building dikes worthwhile. Forest remained available to Mi’kmaw neighbours who hunted there.',
    task: { type: 'multi', prompt: 'Which two details help explain the choice to farm the marsh?',
      options: [right('The tide had deposited rich soil.'), right('Farmers could leave the hunting forest standing.'), other('Salt water was good for wheat.', 'Rain had to wash salt from the soil.'), other('A dike took only a day to build.', 'Dièreville describes many days of shared work.')],
      explain: 'Open the last lines of page 77 and the first lines of page 78 to see how neighbours shared the work.' },
  },
  {
    title: 'The farm stayed put', place: 'Acadie · 1713 · Reading p. 2', exhibit: 'rule',
    story: 'Several generations had grown up by the bay. Families spoke French, attended Catholic churches, and traded with Mi’kmaw neighbours and Boston merchants. After a war in Europe, Britain took control of mainland Acadie.',
    task: { type: 'choice', prompt: 'What changed for a family on its farm in 1713?',
      options: [right('The government claiming authority over the farm'), other('The language the family spoke at home', 'Families continued speaking French.'), other('The location of the farm', 'The political change happened around the families on their land.')],
      explain: 'A change of ruler left relationships across the region in place.' },
  },
  {
    title: 'What did the promise mean?', place: 'Acadie · 1713–1755 · Reading p. 2–3', exhibit: 'oath',
    story: 'French soldiers remained at Louisbourg. Some Acadians had cousins in Cape Breton and close ties with Mi’kmaw families. An earlier agreement let Acadians obey the British king and stay neutral in war.',
    task: { type: 'choice', prompt: 'Why did the new demand put these families in a difficult position?',
      options: [right('They might have to fight friends or relatives.'), other('They had agreed to stop trading with Boston.', 'The reading describes continuing trade with Boston.'), other('They had promised never to obey the king.', 'The earlier agreement included obedience to the king.')],
      explain: 'Lawrence demanded a promise to fight for Britain. Acadian leaders refused.' },
  },
  {
    title: 'A message at Grand-Pré', place: 'Grand-Pré · 1755 · Reading p. 3', exhibit: 'dates',
    story: 'On September 5, 418 men and boys gathered at the church. Soldiers blocked the doors. John Winslow read the removal order. A painting by C. W. Jefferys later depicted the gathering.',
    task: { type: 'choice', prompt: 'The painting dates to 1923. Which source could help check its depiction of the order?',
      options: [right('The journal kept by the officer who read it'), other('The title of the painting alone', 'The title identifies the scene. To check the event, look for an account from 1755.'), other('The artist’s memories of that day', 'The painting was made 168 years later.')],
      explain: 'Winslow recorded the order he delivered. His position shaped what he could describe.' },
  },
  {
    title: 'A promise and a letter', place: 'Grand-Pré and Philadelphia · Reading p. 3', exhibit: 'witness',
    story: 'Winslow recorded a promise: “whole familys shall go in the same vessel.” Acadians later wrote from Philadelphia: “Parents were separated from children, husbands from wives”.',
    task: { type: 'answer3', prompt: 'What can we learn by reading these accounts together?',
      steps: ['Choose a claim.', 'Which detail supports it?', 'What does your detail establish?'],
      claims: [
        {claim: 'The officer promised families could travel together.', detail: 'Winslow’s journal says whole families would go in one vessel.', why: 'His words show what families were told before departure.'},
        {claim: 'The witnesses saw different parts of the deportation.', detail: 'The officer read the order. The letter writers experienced its consequences.', why: 'Putting the accounts together lets us compare the order with the outcome.'},
        {claim: 'Some families were separated.', detail: 'The Acadians’ letter describes parents separated from children.', why: 'Their testimony shows the promise did not hold for everyone.'},
      ], wrongDetails: ['The letter says every family stayed together.'], explain: 'Both accounts matter. The letter lets us test the promise against what people experienced.' },
  },
  {
    title: 'Someone else’s farm', place: 'Horton · 1760 · Reading p. 4', exhibit: 'map', sources: ['up-horton'],
    story: 'Britain granted the farms to New England settlers. After a storm breached dikes in 1759, Acadian prisoners were brought in to repair them. Zoom in on the town plan and trace a row of the proposed lots.',
    task: { type: 'choice', prompt: 'In 1764 Acadians could return if they promised loyalty. Why would a returning family need a new place to live?',
      options: [right('Its old land had been granted to other settlers.'), other('Nobody knew how to repair the dikes.', 'Acadian prisoners had already been brought in to repair them.'), other('The 1760 map promised each returning family its house.', 'The map lays out lots. It makes no such promise.')],
      explain: 'Permission to return did not restore a family’s farm.' },
  },
  {
    title: 'Still here', place: 'New Brunswick · 1764 to today · Reading p. 4', exhibit: 'return',
    story: 'Families rebuilt in places such as Memramcook, Bouctouche and Caraquet. They cleared land, fished, kept their language, and raised children. August 15 is National Acadian Day.',
    task: { type: 'multi', prompt: 'Which two details would you use to explain “we are still here”?',
      options: [right('Families raised French-speaking children in new villages.'), right('Communities gather on August 15 to celebrate being Acadian.'), other('Every family returned to its old farm.', 'Many had to build homes elsewhere.'), other('Acadians began arriving from France in 1764.', 'Families here had already lived in Acadie for generations.')],
      explain: 'Home could be rebuilt in another place. Language, family and community connected generations.' },
  },
];

export const marshStops = readings.map(s => ({
  id: s.exhibit, chapter: 'upheaval', title: s.title, place: s.place, intro: s.story,
  month: 2, tasks: [{ ...s.task, sources: s.sources }],
}));
