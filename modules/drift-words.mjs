/** The words and the page of the project "Why does an AI forget what pizza looks like?". */
export const drift = {
  data: 'drift',
  key: 'r',
  caption: 'The AI learned 20 new dishes. Now a search for pizza finds fewer pizzas.',
  small: '',
  line: 'Photos: CC BY 2.0, <a href="data/drift/credits.html">credits</a>',
  tile: 'data/drift/tile.webp',
  turn: '<button type="button" id="r-turn" class="turn">Show it one more old photo. Arrow down: take it back</button>',
  about: 'When an AI learns something new, everything it learned before shifts a little. What it had saved about the old things no longer fits. I study how to find out where the old things have moved, using only a few old examples, so that the AI does not have to learn everything again.',
  measured: [
    'The circle holds exactly the 60 closest of 1,440 photos. Other distances on the table have no meaning. This is one small AI, trained once.',
    '“Your turn” uses ten of the 20 old photos. The pin moves by the average shift of the photos you show, and every count is measured.',
    'The search finds more pizzas than at the start because the AI has seen many more photos since then. With all 30 old photos it would be 27.',
  ],
  research: 'How can an AI keep track of old things while it learns new ones?',
};
