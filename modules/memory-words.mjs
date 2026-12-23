/** The words and the page of the project "Does the AI know the bird, or only the photo?". */
export const memory = {
  data: 'memory',
  key: 'f',
  caption: 'An AI is sure of 155 of 158 birds. Move the camera a little: of 41.',
  small: '',
  line: 'Photos: iNaturalist, <a href="data/memory/credits.html">credits</a>',
  tile: 'data/memory/tile.webp',
  turn: '<button type="button" id="f-turn" class="turn">Arrow keys move the frame, plus and minus change its size, Enter: next photo</button><p id="f-own" class="own"><button type="button" id="f-choose">Choose a photo</button><span>It stays on this device.</span><button type="button" id="f-birds" hidden>Back to our birds</button></p><input type="file" id="f-file" accept="image/*" hidden aria-label="A photo of your own">',
  measured: [
    'The stronger the print, the surer the AI is of the right bird. Sure: at least 90%.',
    'Every value is measured: 158 photos, the whole one and 567 frames in each. Between two measured places the nearest one counts. The small squares under the photo are the 81 places of a frame of this size.',
    'The move in the film is the same for all: 6% nearer, into the lower right corner. While the second AI learns, about half of its new views are mirrored. One small AI, one run.',
    'Your own photo is learned by two much smaller AIs, on your computer, together with 16 of our birds. It is not sent and not kept. Both look 500 times at every photo. “Knows”: at least 50% sure.',
  ],
  research: 'What do memorised examples still teach a network?',
};
