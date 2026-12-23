/** The words and the page of the project "Why does an AI forget what pizza looks like?". */
export const drift = {
  data: 'drift',
  key: 'r',
  slot: '4',
  caption: 'Search for pizza: 16 of the first 60 photos are pizza',
  line: 'Photos: CC BY 2.0, <a href="data/drift/credits.html">credits</a>',
  steps: ['Search: pizza', 'It learns new dishes', 'Keep a few photos'],
  tile: 'data/drift/tile.webp',
  /** The search as on a phone: a picture of a field, not one to type in. */
  search: '<p class="search" role="img" aria-label="A photo search for the word pizza"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.4 15.4 21 21"/></svg>pizza</p>',
  side: `<div class="side"><canvas id="r-big0" class="big"></canvas><p id="r-cap0" class="cap"></p><canvas id="r-big1" class="big"></canvas><p id="r-cap1" class="cap"></p></div>`,
  tools: `<div id="r-slide"><label for="r-s"><span id="r-what"></span> <output id="r-sv"></output></label><input id="r-s" class="range" type="range" min="0" step="1"></div>`,
};
