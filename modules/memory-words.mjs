/** The words and the page of the project "Does the AI know the bird, or only the photo?". */
export const memory = {
  data: 'memory',
  key: 'f',
  caption: 'This AI knows 155 of 158 birds, and only 41 after a small camera move.',
  small: '',
  line: 'Photos: iNaturalist, <a href="data/memory/credits.html">credits</a>',
  tile: 'data/memory/tile.webp',
  turn: '<button type="button" id="f-turn" class="turn">Arrow keys move the frame, plus and minus change its size, Enter: next photo</button><p id="f-own" class="own"><button type="button" id="f-choose" hidden>Choose a photo</button><span>It stays on this device.</span><button type="button" id="f-birds" hidden>Back to our birds</button></p><input type="file" id="f-file" accept="image/*" hidden aria-label="A photo of your own">',
  about: 'An AI usually sees the same examples many times while it learns, and soon it knows them by heart. I study what it can still learn from them after that, and when it helps to show each example in a slightly new way. This matters for an AI that keeps learning new things and can keep only a few old examples.',
  measured: [
    'The stronger a photo is printed, the surer the AI is about the bird. “Sure” means at least 90%.',
    'All numbers are measured on 158 photos. For each photo we tested the whole picture and 567 smaller frames inside it. If your frame lies between two of them, you see the result of the nearest.',
    'In the film, every photo is moved in the same way: 6% closer, towards the lower right corner. About half of the new views that the second AI sees are also mirrored. Both are small AIs, trained once.',
    'Two much smaller AIs learn your own photo on your device, together with 16 of our birds. Each looks at every photo 500 times. Your photo is not sent or saved. Here “knows” means at least 50% sure.',
  ],
  research: 'What can an AI still learn from examples it knows by heart?',
};
