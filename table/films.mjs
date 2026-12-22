// One filmed experiment for each work. `until` is the second at which a step comes to rest.
const files = slug => ({
  src: `./table/${slug}.mp4`,
  phone: `./table/${slug}-phone.mp4`,
  poster: `./table/${slug}.webp`,
  phonePoster: `./table/${slug}-phone.webp`
});
export const films = {
  'silent-memory': {
    ...files('silent-memory'),
    steps: [
      {until: 1.9, title: 'Pin what it must keep.', line: 'A network has learned a face. A few points are pinned, and it practises exactly those.'},
      {until: 3.95, title: 'Then it learns something new.', line: 'Watch the cloth between the pins.'},
      {until: 6.15, title: 'Every pin held. The face is gone.', line: 'The pinned points are still exactly right. A point that is right does not pull, so nothing defended the rest.'},
      {until: 10.35, title: 'Keep moving the pins.', line: 'Practise beside what was kept, somewhere new each time, and the whole face has to hold.'}
    ]
  }
};
