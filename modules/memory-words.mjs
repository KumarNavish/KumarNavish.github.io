/** The words and the page of the project "Why does an AI forget birds it practises every day?". */
export const memory = {
  data: 'memory',
  key: 'f',
  caption: 'This AI knows 155 of 158 bird photos, but only 41 in a moved view.',
  small: '',
  line: 'Photos: iNaturalist, <a href="data/memory/credits.html">credits</a>',
  tile: 'data/memory/tile.webp',
  turn: '<button type="button" id="f-turn" class="turn">Arrow keys move the frame, plus and minus change its size, O and P: less and more practice</button><p id="f-own" class="own"><button type="button" id="f-choose" title="It stays on this device">Your own photo</button><button type="button" id="f-other">Another bird</button></p><input type="file" id="f-file" accept="image/*" hidden aria-label="A photo of your own">',
  about: 'An app or a robot that goes on learning cannot keep everything it ever saw. It keeps a few old photos and practises them while it learns new things, so as not to forget. Still it forgets. I ask why, and when it helps to show the old photos in a new way.',
  fresh: 'The surer an AI is of a photo, the less the photo can still change it. A photo known by heart changes it almost not at all, so it no longer protects what was learned, and new birds take over. A new view makes the AI less sure, and the photo teaches again. If that is done too early, it makes things worse. One gap tells when: how much worse the AI does on photos that it has not practised.',
  now: 'We can measure this gap while an AI learns, and decide if its old examples should be shown in new ways. In 266 trainings the gap gave the right answer 85 times in 100. Counting how often the AI had practised gave it 72 times in 100, and the right count is more than 20 times larger for one AI than for another.',
  says: 'The gradient of a replayed example is bounded by a constant times 1 − exp(−loss), so fitted memories stop opposing interference. The difference between held-out and stored loss predicts whether augmented replay helps: its benefit over stored inputs changes sign at a gap of about 1.18, which is right in 226 of 266 settings.',
  measured: [
    'The film shows one AI that learned 200 kinds of birds in 20 lessons, ten kinds at a time. Each time it saw ten new photos, it practised ten of 2,000 saved photos, or 16 times ten. That is the handle. “Practises every day” stands for this.',
    'On the left lie 120 of its saved photos of the first 20 kinds, on the right 120 other photos of the same kinds, which it never practised. A photo counts as right if the right name is its best guess. After 20 kinds it has 20 names to choose from, after 200 kinds it has 200. This alone makes the test harder, so not all of the fall from 66 to 33 is forgetting.',
    'A print is as strong as the chance that the AI gives to the right bird. Red is the rest. It sets the limit of how much a photo can change the AI, not the exact amount. For the four new birds it was measured just before their lesson.',
    'The gap is the difference of the mean loss, over all lessons: 1.14 with little practice, 3.0 with 16 times as much. The blue line stands at 1.18, so our first case lies just before it. At that point the AI is typically a little over three times as sure of a practised photo as of a new one.',
    'The counts of the 120 other photos come from one training run each. After little practice: 33 with the same view, 26 with new views. After 16 times as much: 20 and 35. On all 1,200 test photos, of all 200 kinds, it is 17 and 14 in 100 after little practice, and 18 and 23 after much.',
    'The 266 other trainings come from the draft of the paper, with several kinds of pictures and AIs. Each photo in the last picture stands for one of them; only the number of red ones is measured, not which ones. The gap was right in 226, and counting the practice in 72 of 100. The gap is a rule of thumb, not a law.',
    'In “Your turn” a much smaller AI learns the photo on your device, together with 16 of our birds. It looks at every photo 100 times. If your frame lies between two measured places, you see the nearest. Your photo is not sent or saved.',
  ],
  research: 'When do old examples stop protecting what an AI has learned?',
};
