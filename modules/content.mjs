import { memory } from './memory-words.mjs';
import { drift } from './drift-words.mjs';
/** The words of the site. The build writes them into index.html, so that they can be read without JavaScript. */
export const site = 'https://kumarnavish.github.io/';
export const name = 'Navish Kumar';
export const role = 'PhD student in machine learning, University of Basel';
export const group = 'Optimization of Machine Learning Systems group, with Aurelien Lucchi. Before that, IIT Kharagpur.';
export const question = 'I study what AI forgets, what it only learns by heart, and when you can trust it.';
/** For somebody who knows nothing. The number is that of the films below. */
export const before = 'Nine short films, each under a minute. You need to know nothing before.';
export const email = 'navish.kumar@unibas.ch';
export const profiles = [
  ['Google Scholar', 'https://scholar.google.com/citations?user=BFCHfngAAAAJ'],
  ['GitHub', 'https://github.com/KumarNavish'],
  ['University profile', 'https://dmi.unibas.ch/de/personen/navish-kumar/'],
];

/**
 * keep: the one sentence to keep from the film: the last thing before "Your turn", and then at the top of it.
 * Current work. caption, small: the words beside the sheet of cards on the home page. data: a file or folder in data/; key: the letter of the elements of its page; turn: the button that does by keyboard what the hand does; measured: what is exact in the film.
 */
export const projects = [
  { id: 'memory', question: 'Does the AI know the bird, or only the photo?',
    keep: 'Test with something new, not with what was practised.', ...memory },
  { id: 'drift', question: 'Why does an AI forget what pizza looks like?',
    keep: 'A few old examples bring back what was forgotten.', ...drift },
  {
    id: 'majority',
    data: 'majority.json',
    key: 'm',
    tile: 'assets/works/majority.webp',
    question: 'Two of three AIs agree. Are they right?',
    keep: 'Ask three AIs once, not one AI three times.',
    caption: 'What two of three AIs say to 160 questions',
    small: 'Dark: right. Red: wrong. White: all three differ.',
    turn: '<button type="button" id="m-turn" class="turn">Another answer; up and down: three AIs or one</button>',
    measured: [
      'Three open AIs, each asked 160 questions 32 times. You see one round; “in 100” counts all of them. Other questions and other AIs give other numbers.',
      'The one that is asked three times is the one of the three that repeats itself most. The two others, when they say the same three times, are right 92 in 100 times.',
      'Eight is the fewest corrections that will do, on average over the rounds. 95 in 100: of the questions where at least two AIs agree, 146 of 160; before the corrections it was 90.',
      'Your turn: you ask the AIs yourself. This page asks nobody and sends nothing.',
    ],
    research:
      'How many answers must change before a two-of-three majority reaches a given coverage and error rate?',
  },
  {
    id: 'distillation',
    data: 'distillation.json',
    key: 'd',
    tile: 'assets/works/distillation.webp',
    question: 'Why does an AI answer differently each time?',
    keep: 'An AI picks every word by chance, likely ones more often.',
    caption: '160 sentences. The last word is missing.',
    small: 'The surer the AI, the larger the word. Red: all other words together.',
    turn: '<button type="button" id="d-turn" class="turn">Another sentence; up and down: daring or careful</button>',
    measured: [
      'The chances are those of one open AI. A word is as large as its chance; red: all but the four likeliest.',
      'Chat programs call the dial “temperature”: 1 is the AI as it comes, careful is 0.6, daring 1.5.',
      'Pale red: from its four words and one number, taken at daring, the small AI cannot know how much is red elsewhere. Red is the least that is possible, pale red reaches up to the most. The second number is taken in the middle of the dial, so the pages agree there and at daring; between and beyond, the small AI is surer than before, but not sure.',
      'The draws are by chance, from the 48 likeliest words. Red: any other word.',
    ],
    research:
      'How much of a teacher’s output must be stored so that a student can learn from it at any temperature?',
  },
];

/** Published papers. ask: the question; caption: above the sheet of cards; paper: what it shows, in the words of the paper. */
export const papers = [
  {
    id: 'natural-gradient',
    key: 'n',
    turn: '<button type="button" id="n-turn" class="turn">Rain or dry that morning. Up and down: another morning</button>',
    measured: [
      'Weather of Seattle, 2015 (NOAA). The 160 are copies of one forecaster. At first most of them, 144, say 6 to 95%, after the 60 days 47 to 79%. “It said”: their middle, on each evening from the 60 days before.',
      'Your turn: the same way of learning, from two things only: was it wet the day before, and the day before that? 14 days are not much, so the 160 still differ. Real forecasts know far more. The days you tap are sent nowhere and not kept.',
    ],
    ask: 'What does a 62% chance of rain mean?',
    keep: '62% means: of 100 such days, 62 are wet.',
    caption: '160 forecasts for one day, before and after a look at 60 days',
    paper:
      'square-root natural-gradient variational inference converges exponentially fast for a strongly convex, smooth loss, bounded spread and small steps.',
    title: 'Optimization Guarantees for Square-Root Natural-Gradient Variational Inference',
    authors: ['Navish Kumar', 'Thomas Möllenhoff', 'Mohammad Emtiyaz Khan', 'Aurelien Lucchi'],
    venue: 'Transactions on Machine Learning Research (TMLR), 2025',
    links: [
      ['PDF on OpenReview', 'https://openreview.net/pdf/3da75e8a611992da2d33233fc5bfa44e66728d85.pdf'],
      ['arXiv', 'https://arxiv.org/abs/2507.07853'],
    ],
  },
  {
    id: 'urban-microregions',
    key: 'u',
    measured: 'The shares of long stops are read off Figure 1 of the paper, ±3 in 100. 95 and 147 seconds: half of the stops there are shorter, half longer; the drive between them is not counted. The drive and the places of the stops are an example. The streets are those of OpenStreetMap and Overture Maps.',
    line: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    turn: '<a class="map" href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>',
    ask: 'Where in Boston does a delivery take longest?',
    keep: 'A round in the city takes half as long again.',
    caption: '160 pieces of Boston. Red: many long stops. Blue: none or few. © OpenStreetMap',
    paper:
      'delivery performance across urban micro-regions, clustered by their streets.',
    title: 'Modelling the performance of delivery vehicles across urban micro-regions to accelerate the transition to cargo-bike logistics',
    authors: [
      'Max Schrader',
      'Navish Kumar',
      'Nicolas Collignon',
      'Esben Sørig',
      'Soonmyeong Yoon',
      'Akash Srivastava',
      'Kai Xu',
      'Maria Astefanoaei',
    ],
    venue: 'NeurIPS 2022 workshop; arXiv preprint 2023',
    links: [['arXiv', 'https://arxiv.org/abs/2301.12887']],
  },
  {
    id: 'gain-graphs',
    key: 'g',
    turn: '<button type="button" id="g-turn" class="turn">Another line. Up and down change its note</button>',
    measured: [
      'Time differences of 23 December; two notes are from July. The trip begins at the time that it is in Basel now. Flying takes no time here.',
      'The number: every city may set its clock as it likes, and it may count a little more or less than another. The number is the least that still does not fit, all notes together.',
    ],
    ask: 'Do all these clocks agree?',
    keep: 'If a round trip does not add up, a step is wrong.',
    caption: '160 round trips. After 80 your watch is wrong, until two old notes are corrected.',
    paper:
      'the smallest eigenvalue of the normalized Laplacian of a connected gain graph is 0 exactly when the graph is balanced.',
    title: 'Normalized Laplacians for gain graphs',
    authors: ['M. Rajesh Kannan', 'Navish Kumar', 'Shivaramakrishna Pragada'],
    venue: 'American Journal of Combinatorics, 2022',
    links: [['arXiv', 'https://arxiv.org/abs/2009.13788']],
  },
  {
    id: 'spectral-bounds',
    key: 'l',
    turn: '<button type="button" id="l-turn" class="turn">Send this guest out, or bring the guest back. Up and down: another guest</button>',
    measured: [
      'The parties are made up. In the film 8 of the 21 things that any two say are wrong by three hours. A line is as red as the share of its rounds of three that do not add up.',
      'The number: everybody may move their own hour as they like, and it may count more or less than another. 2.06 is the least that still does not fit, all 21 together. One guest fewer lowers it by at most 1; it may also rise.',
    ],
    ask: 'How many of these seven guests are wrong?',
    keep: 'You can know how many are wrong before you know who.',
    caption: 'Seven guests, 35 rounds of three. Red: what the three say does not add up.',
    paper:
      'the smallest eigenvalue of the gain Laplacian is at most the frustration number, the fewest vertices whose removal leaves a balanced graph.',
    title: 'Bounds for the extremal eigenvalues of gain Laplacian matrices',
    authors: ['M. Rajesh Kannan', 'Navish Kumar', 'Shivaramakrishna Pragada'],
    venue: 'Linear Algebra and its Applications, 2021',
    links: [
      ['arXiv', 'https://arxiv.org/abs/2102.07560'],
      ['DOI', 'https://doi.org/10.1016/j.laa.2021.05.009'],
    ],
  },
  {
    id: 'interaction-dynamics',
    key: 'w',
    turn: '<button type="button" id="w-turn" class="turn">The next topic; then left or right</button>',
    measured: 'Length of a bar: how often they write about it. Read off Figure 6 of the group’s 2018 preprint on the same subject.',
    ask: 'What do people who post hate write about, and what do those who answer them?',
    keep: 'Hate swears. The answers talk about law and government.',
    caption: '11 topics. Blue: those who answer. Red: those who post hate.',
    paper:
      'topics that differ clearly between the tweets of hate users and counter users.',
    title: 'Interaction dynamics between hate and counter users on Twitter',
    authors: ['Binny Mathew', 'Navish Kumar', 'Pawan Goyal', 'Animesh Mukherjee'],
    venue: 'Proceedings of the 7th ACM IKDD CoDS and 25th COMAD, pages 116–124, 2020',
    links: [['DOI', 'https://doi.org/10.1145/3371158.3371172']],
  },
];

/** The years from the first to the last: where, and in the column of its year every work, by the id of its project or paper, its plain name and its field. */
export const years = [2017, 2026];
export const places = [
  { from: 2017, to: 2022, name: 'IIT Kharagpur', what: 'BSc and MSc in Economics' },
  { from: 2022, name: 'University of Basel', what: 'PhD in machine learning, with Aurelien Lucchi' },
];
export const works = [
  [2020, 'interaction-dynamics', 'Hate and answers', 'social media'],
  [2021, 'spectral-bounds', 'Who is wrong?', 'spectral graph theory'],
  [2022, 'gain-graphs', 'Clocks that agree', 'spectral graph theory'],
  [2022, 'urban-microregions', 'Deliveries', 'city logistics'],
  [2025, 'natural-gradient', 'Rain or not', 'variational inference'],
  [2026, 'distillation', 'Teaching small AIs', 'distillation'],
  [2026, 'majority', 'AIs that vote', 'majority voting'],
  [2026, 'memory', 'Learning by heart', 'continual learning'],
  [2026, 'drift', 'Forgetting', 'continual learning'],
];
