/** The words and the page of the project "Why does an AI forget birds it practises every day?". */
export const memory = {
  data: 'memory',
  key: 'f',
  caption: 'This AI knows 155 of 158 birds, and only 41 after a small camera move.',
  small: '',
  line: 'Photos: iNaturalist, <a href="data/memory/credits.html">credits</a>',
  tile: 'data/memory/tile.webp',
  turn: '<button type="button" id="f-turn" class="turn">Arrow keys move the frame, plus and minus change its size, O and P: less and more practice</button><p id="f-own" class="own"><button type="button" id="f-choose" title="It stays on this device">Your own photo</button><button type="button" id="f-other">Another bird</button></p><input type="file" id="f-file" accept="image/*" hidden aria-label="A photo of your own">',
  about: 'An app or a robot that goes on learning cannot keep everything it ever saw. It keeps a few old photos and practises them while it learns new things, so as not to forget. Still it forgets. I ask why, and when it helps to show the old photos in a new way.',
  fresh: 'An AI learns only as far as it is wrong. A photo that it knows by heart no longer changes it, so it no longer protects what was learned. A new view makes the AI unsure, and the photo teaches again. If that is done too early, it makes things worse. One gap tells when: how much worse the AI does on photos that it has not practised.',
  now: 'We can measure this gap while an AI learns, and decide if its old examples should be shown in new ways. This works for different AIs. Counting how often it practised does not: the right number is more than 20 times larger for one AI than for another.',
  says: 'The gradient of a replayed example is bounded by a constant times 1 − exp(−loss), so fitted memories stop opposing interference. Fresh augmentation restores it, and its benefit over stored inputs changes sign at a loss gap of about 1.18 between probe and memory examples.',
  measured: [
    'The film shows one AI that learned 200 kinds of birds in 20 lessons, ten kinds at a time. Each time it saw ten new photos, it practised ten of 2,000 saved photos, or 16 times ten. That is the handle. “Practises every day” stands for this.',
    'On the left lie 120 of its saved photos of the first 20 kinds, on the right 120 other photos of the same kinds, which it never practised. A photo counts as right if the right name is its best guess of 200.',
    'A print is as strong as the chance that the AI gives to the right bird. Red is the rest. It is the limit of how much a photo can change the AI. For the four new birds it was measured just before their lesson.',
    'The gap is the difference of the mean loss, over all lessons: 1.14 with little practice, 3.0 with 16 times as much. The blue line is 1.18 long. At that point the AI is typically a little over three times as sure of a practised photo as of a new one.',
    'The four counts of new photos come from one training run each: 33 and 20 with the same view, 26 and 35 with new views. On all 1,200 test photos it is 17 and 18 in 100, and 14 and 23.',
    'The 266 tests are other training runs, with several kinds of pictures and AIs. The film shows how many the gap got right, on photos of our birds. The gap is a rule of thumb, not a law.',
    'In “Your turn” a much smaller AI learns the photo on your device, together with 16 of our birds. It looks at every photo 100 times. If your frame lies between two measured places, you see the nearest. Your photo is not sent or saved.',
  ],
  research: 'When do old examples stop protecting what an AI has learned?',
};
