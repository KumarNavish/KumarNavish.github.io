/** The words and the page of the project "An AI has learned new things. Where did pizza go?". */
export const drift = {
  data: 'drift',
  key: 'r',
  caption: 'The AI learned 20 new dishes. Now a search for pizza finds fewer pizzas.',
  small: '',
  line: 'Photos: CC BY 2.0, <a href="data/drift/credits.html">credits</a>',
  tile: 'data/drift/tile.webp',
  turn: '<button type="button" id="r-turn" class="turn">More old photos for each dish. Left and right: fewer, more</button>',
  about: 'An AI remembers pizza as one place: the middle of all pizza photos it has seen. When it learns new dishes, every photo moves to another place, but the remembered one stays behind. Most old photos are gone by then, to save space or for privacy, and learning everything again is expensive. I ask how to move the memory with only a few old photos.',
  fresh: 'There are two guides: how all other photos moved, and how the few old pizza photos moved. I found a simple rule for how much to trust the few: photos / (photos + 2). One photo counts a third, five count five sevenths, and the rest is borrowed from all other dishes. With one or a few photos per dish this works better than each dish finding its own way. With many photos, its own way is slightly better. What matters is that a saved photo shows the same dish. If it also looks similar matters almost nothing.',
  now: 'We can bring old memories closer to their place with one or a few saved photos for each thing, without learning everything again. In a test with 100 dishes, five photos for each did almost as well as all of them: 40 and 41 of 100 answers were right.',
  says: 'Stored class means are moved by a shared ridge map plus the class’s own shift, estimated from its n replayed examples and shrunk towards the common shift with weight n / (n + 2). With sparse replay this beats separate local maps for every class (35.3 against 31.8% nearest-mean accuracy at one example per class, 39.8 against 36.9% at five; 100 food classes, 10 tasks). With full replay the separate maps lead slightly (41.9 against 41.4%).',
  measured: [
    'The circle holds exactly the 60 photos closest to the pin, of 1,440. The counts 22, 16, 11 and 26 are measured, in one small AI, trained once for this page.',
    'Where a photo lies on the table is drawn, not measured. While you pull the pin, only the count at the end of the blue line is measured.',
    'The lines in the close view are measured, seen from above the two ways: how the others would move the pin, and how all 30 pizzas moved. The five photos are examples, chosen so that none covers another. In truth their ways differ much more than a flat picture can show.',
    'The pin goes photos / (photos + 2) of the way from where all others went to where the old pizzas went: a third with one photo, five sevenths with five. In our small AI one old photo alone does not help yet: it finds 15 pizzas, and a pin that stays finds 16. Over the 100 dishes of the larger test one photo helps clearly.',
    'With two old photos the small AI finds 19 pizzas, with 20 it finds 28, and with all 30 it finds 27. This is more than the 22 at the start because the AI has seen many more photos since then. So the fair comparison is with the 16 of a pin that stays.',
    'The larger test has 100 dishes, learned in ten steps, and is the mean of ten runs. The AI is shown a food photo and must name the dish. The 100 photos stand for 100 answers; which of them are red or have a blue edge is an example, only the counts are measured. With one photo per dish they are 31.8 for each dish on its own and 35.3 when it borrows, with five 36.9 and 39.8, with all 41.9 and 41.4. The film rounds them. “All” is about 59 photos per dish.',
    'With no old photo at all, a separate way for every dish is half a photo in 100 better. When the dishes were learned in 50 steps, it was level at 10 photos and ahead from 20 on.',
  ],
  research: 'How can an AI keep its old memories in place while it learns?',
};
