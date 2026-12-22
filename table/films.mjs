// One experiment for each work: a film, where `until` is the second at which a step comes to rest, or a picture for
// each step, 1600 by 900.
const pictures = slug => ({
  poster: `./table/${slug}.webp`,
  phonePoster: `./table/${slug}-phone.webp`
});
const files = slug => ({
  src: `./table/${slug}.mp4`,
  phone: `./table/${slug}-phone.mp4`,
  ...pictures(slug)
});
export const films = {
  'gain-graphs': {
    ...pictures('gain-graphs'),
    steps: [
      {title: 'Take out every twist.', line: 'Turning a post flips both ribbons that touch it. Two half turns can cancel.', picture: './table/gain-graphs-1.webp'},
      {title: 'One twist remains.', line: 'Turn a post and the twist moves. An odd number of half turns stays odd.', picture: './table/gain-graphs-2.webp'},
      {title: 'Which loop can never close?', line: 'Follow the red edge. The shared ribbon counts once in each loop.', picture: './table/gain-graphs-3.webp'}
    ]
  },
  'spectral-bounds': {
    ...pictures('spectral-bounds'),
    steps: [
      {title: 'Make it lie flat.', line: 'Two loops buckle. Cut as few ribbons as you can.', picture: './table/spectral-bounds-1.webp'},
      {title: 'Cut at the buckle.', line: 'One loop opens. The other stays twisted.', picture: './table/spectral-bounds-2.webp'},
      {title: 'Cut the shared ribbon instead.', line: 'A single cut opens both loops. The smallest eigenvalue gives a lower bound on the number of cuts.', picture: './table/spectral-bounds-3.webp'}
    ]
  },
  opening: {...files('opening'), steps: []},
  'signed-drift': {
    ...pictures('signed-drift'),
    steps: [
      {title: 'What a network knows.', line: 'Each boat is one example. Each colour is one class.', picture: './table/signed-drift-1.webp'},
      {title: 'One is no longer kept.', line: 'Where would it be later?', picture: './table/signed-drift-2.webp'},
      {title: 'The network learns on.', line: 'Everything it knew drifts.', picture: './table/signed-drift-3.webp'},
      {title: 'Do not ask the neighbour.', line: 'Ask those of its own kind. They show where it went.', picture: './table/signed-drift-4.webp'}
    ]
  },
  'sparse-cache': {
    ...pictures('sparse-cache'),
    steps: [
      {title: 'Two leftovers, one weight.', line: 'A large model saves its few best guesses, and only the total of all the others. The others can be two big ones or thirty tiny ones.', picture: './table/sparse-cache-1.webp'},
      {title: 'Change the temperature.', line: 'Cooling a model does what warmth does to ice: the small ones go first.', picture: './table/sparse-cache-2.webp'},
      {title: 'The total was right once.', line: 'What was saved is exact at the temperature it was saved at, and at no other.', picture: './table/sparse-cache-3.webp'}
    ]
  },
  'majority': {
    ...files('majority'),
    steps: [
      {until: 3.5, title: 'Three models vote.', line: 'Two are right, one is wrong. The vote comes out right.'},
      {until: 7, title: 'Ten questions.', line: 'Every model is right six times in ten. Count any colour.'},
      {until: 9, title: 'The vote is right four times.', line: 'Worse than each of the three models that voted.'},
      {until: 13, title: 'Same marbles, moved. Now nine.', line: 'Each model is still right six times in ten. Only where they are wrong together has changed.'}
    ]
  },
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
// Scenes whose films are not in this folder yet; each moves up with its files.
export const awaited = {
  'natural-gradient': {
    ...files('natural-gradient'),
    steps: [
      {until: 2, title: 'A belief has a middle and a spread.', line: 'Where a model puts its guess, and how sure it is.'},
      {until: 4, title: 'Each step improves both.', line: 'The guess moves and the doubt shrinks, together.'},
      {until: 7, title: 'From anywhere, it arrives.', line: 'Proved for a bowl that curves everywhere, with steps that are not too long.'}
    ]
  },
  'urban-microregions': {
    ...files('urban-microregions'),
    steps: [
      {until: 2, title: 'How long will this delivery take?', line: 'Not the ride. The minutes at the door.'},
      {until: 4, title: 'Look around the door.', line: 'Shops, crossings, houses: the map already knows them.'},
      {until: 7, title: 'The streets help to predict it.', line: 'Other surroundings, another service time.'}
    ]
  },
};
