/** The words and the page of the project "Why does a photo search lose your pizza after an update?". */
export const drift = {
  data: 'drift',
  key: 'r',
  line: 'Photos: CC BY 2.0, <a href="data/drift/credits.html">credits</a>',
  turn: '<input type="range" id="r-turn" class="turn" min="0" max="100" value="0" aria-label="Moves the marble to its next place">',
  about: 'A photo search finds your pizza photos when you type pizza. For this it remembers one place for pizza: the middle of all pizza photos it has learned from. An update teaches it new dishes, and then every photo moves to another place, but the remembered one stays behind. Most old photos are gone by then, to save space or for privacy, and learning everything again is expensive. I ask how to move the remembered place with only a few old photos.',
  fresh: 'There are two guides: how all other photos moved, and how the few kept pizza photos moved. The remembered place belongs somewhere between the two. The kept photos are usually also practised, again and again, so that the program does not forget them. I found that this makes them a bad guide: the program comes to know them by heart, and they no longer move like other pizzas. The usual rule does not notice. It trusts them more and more, while the best trust falls.',
  now: 'Keep one photo in ten apart, and never practise it. It moves like a photo the program has not seen, so it shows how far to trust the others. In a test with 100 dishes learned in 50 steps, 35 of 100 answers were right this way, and 15 if the remembered places were left alone. Much of the gain comes from moving the places at all.',
  says: 'Stored class means are moved by a map shared by all classes plus a class-specific shift, estimated from replayed examples. The best weight on this shift falls as the examples are replayed more often, while the weight estimated from the same examples rises towards one. A tenth of the stored examples, never replayed, gives an estimate without this bias.',
  measured: [
    'The town holds 1,440 food photos, 60 of each of 24 dishes. The brass ring holds exactly the 60 photos closest to the pin. The counts 22, 16 and 26 are measured, in one small program, trained once for this page. By luck, 60 photos would hold two or three pizzas. A real photo search is much better.',
    'Where in or outside the ring a photo stands is drawn: photos of one dish stand together, and each dish keeps its quarter. How high a block is means nothing, only that pizzas are higher. Photos that never came close to the pin are smaller.',
    'The ways in the close view are measured, seen from above the two directions: how all other photos moved, and how all pizzas moved. The program never practised its five kept photos, so here they are good guides. The pin goes five sevenths of the way to their middle. In truth their ways differ much more than a flat picture can show.',
    'The blue and the red pin come from a larger test with 100 kinds of pictures, 50 of them old. These were not food. The program saw 0, 4, 16 or 64 of its old photos in each step of learning. The best place was 77, 57, 18 and 15 in 100 of the way from where all others went to where the kept photos went. The usual rule says 78, 95, 97 and 97.',
    'In a test like this, the way of the kept photos and the way of photos the program had not practised point 44 degrees apart at first, and 87 degrees in the end. So they have almost nothing to do with each other any more. The pizzas beside the thread are an example: they stand where the blue pin says, and how far behind the thread is drawn.',
    'The test with 100 dishes is another, larger program that names the dish in a photo. It learned them in 50 steps. Left alone, 14.7 of 100 answers were right, and with one photo in ten kept apart 35.0. The 100 blocks stand for 100 answers. Which of them are right is an example.',
    'Limits: a photo that is kept apart cannot be practised, and this costs a little, 0.2 to 1.7 answers in 100. On large programs that an update changes only slightly, the gain is small.',
  ],
  research: 'How can a program keep its old memories in place while it learns?',
};
