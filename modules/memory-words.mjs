/** The words and the page of the project "Does the AI know the bird, or only the photo?". */
const steps = ['Flashcards', 'By heart', 'The photo, not the bird', 'A new view each time'];
export const memory = {
  data: 'memory',
  key: 'f',
  slot: '3',
  caption: '158 bird photos, kept by an AI like flashcards',
  line: 'Photos: iNaturalist, <a href="data/memory/credits.html">credits</a>',
  steps,
  tile: 'data/memory/tile.webp',
  main: (nav, end) => `<div class="head"><p id="f-l"></p></div>
  <div id="f-box" class="box" tabindex="0"><p id="f-r"></p><div id="f-side"><canvas id="f-big"></canvas><p id="f-one"></p><canvas id="f-cut"></canvas><p id="f-two"></p></div></div>
  <div class="bar">${nav}<p class="say" id="f-say"></p></div>
  <div class="under"><p id="f-text" class="text" aria-live="polite"></p><div class="tools">
   <div id="f-time"><label for="f-t">looked at <output id="f-looks"></output> times on average</label><input id="f-t" class="range" type="range" min="0" step="1"></div>
   <p class="acts" id="f-shiftp"><button id="f-shift" type="button">Move the camera</button></p>
  </div>${end}</div><p id="f-live" class="unseen" aria-live="polite"></p>`,
};
