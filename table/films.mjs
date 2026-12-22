// One filmed experiment for each work. `until` is the second at which a step comes to rest.
const files = slug => ({
  src: `./table/${slug}.mp4`,
  phone: `./table/${slug}-phone.mp4`,
  poster: `./table/${slug}.webp`,
  phonePoster: `./table/${slug}-phone.webp`
});
export const films = {
  opening: {...files('opening'), steps: []},
  // Three stills held for the player’s step controls.
  'signed-drift': {
    ...files('signed-drift'),
    steps: [
      {until: 2, title: 'Remember the red boat.', line: 'Watch where the other red boats start.'},
      {until: 5, title: 'The breeze moves the boats.', line: 'Each colour shares a drift. Each boat also catches its own gust.'},
      {until: 8, title: 'Where would it be now?', line: 'The white boat shows the estimate from the other reds. The thread leads to the true position.'}
    ]
  },
  // Three stills held for the player’s step controls.
  'sparse-cache': {
    ...files('sparse-cache'),
    steps: [
      {until: 2, title: 'Two leftovers, one weight.', line: 'A large model saves its few best guesses, and only the total of all the others. The others can be two big ones or thirty tiny ones.'},
      {until: 5, title: 'Change the temperature.', line: 'Cooling a model does what warmth does to ice: the small ones go first.'},
      {until: 8, title: 'The same total hid different pieces.', line: 'Two big pieces and thirty crumbs weigh the same at first. After a change, the crumbs lose more.'}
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
  'gain-graphs': {
    ...files('gain-graphs'),
    steps: [
      {until: 2, title: 'Every link is a turn.', line: 'Going from one point to the next rotates what you carry.'},
      {until: 4, title: 'Go round once. Does it close?', line: 'Here the turns do not cancel.'},
      {until: 7, title: "The network's lowest tone knows.", line: 'It is zero exactly when every loop closes.'}
    ]
  }
};
