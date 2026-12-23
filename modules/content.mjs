import { memory } from './memory-words.mjs';
import { drift } from './drift-words.mjs';
/** The words of the site. The build writes them into index.html, so that they can be read without JavaScript. */
export const site = 'https://kumarnavish.github.io/';
export const name = 'Navish Kumar';
export const role = 'PhD student in machine learning, University of Basel';
export const group = 'Optimization of Machine Learning Systems group, with Aurelien Lucchi. Before that, IIT Kharagpur.';
export const question = 'I study what AI forgets, what it only learns by heart, and when you can trust it.';
export const email = 'navish.kumar@unibas.ch';
export const profiles = [
  ['Google Scholar', 'https://scholar.google.com/citations?user=BFCHfngAAAAJ'],
  ['GitHub', 'https://github.com/KumarNavish'],
  ['University profile', 'https://dmi.unibas.ch/de/personen/navish-kumar/'],
];

/**
 * Current work. caption, small: the words beside the sheet of cards on the home page. data: a file or folder in data/; key: the letter of the elements of its page; turn: the button that does by keyboard what the hand does; measured: what is exact in the film.
 */
export const projects = [
  { id: 'memory', question: 'Does the AI know the bird, or only the photo?', ...memory },
  { id: 'drift', question: 'Why does an AI forget what pizza looks like?', ...drift },
  {
    id: 'majority',
    data: 'majority.json',
    key: 'm',
    tile: 'assets/works/majority.webp',
    question: 'Two of three AIs agree. Are they right?',
    caption: 'What two of three AIs say to 160 questions',
    small: 'Dark: right. Red: wrong. White: all three differ.',
    turn: '<button type="button" id="m-turn" class="turn">Show the next question</button>',
    measured: ['Three open AIs, each asked 160 questions 32 times.', 'The fewest answers that must change: on average over the rounds, with at least 90 of 100 questions answered.'],
    research:
      'How many answers must change before a two-of-three majority reaches a given coverage and error rate?',
  },
  {
    id: 'distillation',
    data: 'distillation.json',
    key: 'd',
    tile: 'assets/works/distillation.webp',
    question: 'What must a big AI tell a small one?',
    caption: '160 sentences. The last word is missing.',
    small: 'The surer the AI, the larger the word. Red: all other words together.',
    turn: '<button type="button" id="d-turn" class="turn">One number</button>',
    measured: ['The chances are those of one open AI. The larger a word, the likelier it is; red: all other words together.', 'A red field that moves: its size is not known.'],
    research:
      'How much of a teacher’s output must be stored so that a student can learn from it at any temperature?',
  },
];

/** Published papers. ask: the question; caption: above the sheet of cards; paper: what it shows, in the words of the paper. */
export const papers = [
  {
    id: 'natural-gradient',
    key: 'n',
    turn: '<button type="button" id="n-turn" class="turn">The next day</button>',
    measured: 'Weather of Seattle (NOAA). “Rain”: a chance over 50%. The majority was right on 261 of 365 days, “same as today” on 257.',
    ask: 'How sure is the forecast that it will rain?',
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
    measured: 'The shares of long stops are read off Figure 1 of the paper, ±3 in 100. The drive and the places of the stops are an example. The streets are those of OpenStreetMap and Overture Maps.',
    line: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    ask: 'Where in Boston does a delivery take longest?',
    caption: '160 pieces of Boston. Red: many long stops. Blue: none or few.',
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
    turn: '<button type="button" id="g-turn" class="turn">Another line; up and down change its note</button>',
    measured: 'Time differences of 23 December; two notes are from July. Flying takes no time here.',
    ask: 'Do all these clocks agree?',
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
    turn: '<button type="button" id="l-turn" class="turn">Leave out the next city, or put it back</button>',
    measured: 'Eight of the 21 notes are wrong by three hours. Flying takes no time here.',
    ask: 'How many cities must you leave out until all clocks agree?',
    caption: '99 ways to leave out cities. In 8, the dark ones, all clocks agree.',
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
    turn: '<button type="button" id="w-turn" class="turn">The next topic</button>',
    measured: 'Length of a bar: how often they write about it. Read off Figure 6 of the group’s 2018 preprint on the same subject.',
    ask: 'What do people who post hate write about, and what do those who answer them?',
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
  [2021, 'spectral-bounds', 'Clocks that do not', 'spectral graph theory'],
  [2022, 'gain-graphs', 'Clocks that agree', 'spectral graph theory'],
  [2022, 'urban-microregions', 'Deliveries', 'city logistics'],
  [2025, 'natural-gradient', 'Rain or not', 'variational inference'],
  [2026, 'distillation', 'Teaching small AIs', 'distillation'],
  [2026, 'majority', 'AIs that vote', 'majority voting'],
  [2026, 'memory', 'Learning by heart', 'continual learning'],
  [2026, 'drift', 'Forgetting', 'continual learning'],
];
