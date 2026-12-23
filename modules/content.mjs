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
 * Current work. data: a file or folder in data/; key: the letter of the elements of its page; slot: the number of its place on the home page.
 */
export const projects = [
  {
    id: 'distillation',
    data: 'distillation.json',
    key: 'd',
    slot: '',
    tile: 'assets/works/distillation.webp',
    question: 'What must a big AI tell a small one?',
    caption: '160 sentences. The last word is missing.',
    steps: ['Guess the next word', 'Too much to write down', 'Strict or free', 'One more number'],
    research:
      'How much of a teacher’s output must be stored so that a student can learn from it at any temperature?',
  },
  {
    id: 'majority',
    data: 'majority.json',
    key: 'm',
    slot: '2',
    tile: 'assets/works/majority.webp',
    question: 'Two of three AIs agree. Are they right?',
    caption: '160 questions, three AIs',
    steps: ['Ask three AIs', 'Ask again', 'Vote in another order', 'What must change'],
    research:
      'How many answers must change before a two-of-three majority reaches a given coverage and error rate?',
  },
  { id: 'memory', question: 'Does the AI know the bird, or only the photo?', ...memory },
  { id: 'drift', question: 'Why does an AI forget what pizza looks like?', ...drift },
];

/** Published papers. ask: the question; shows: what the picture beside it shows; paper: the same in the words of the paper. */
export const papers = [
  {
    id: 'natural-gradient',
    ask: 'How sure is the forecast that it will rain?',
    shows:
      'Real weather of Seattle (NOAA), learned from the 60 days before. In 2015 the advice was right on 261 of 365 days, “same as today” on 257.',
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
    ask: 'Where in Boston does a delivery take longest?',
    shows:
      'The stronger the colour, the more stops are long. Planned Amazon stops, read off Figure 1, about ±3 in 100. Streets © OpenStreetMap contributors, Overture Maps Foundation.',
    paper:
      'delivery performance across urban micro-regions, clustered by their streets into urban and residential.',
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
    ask: 'Do all these clocks agree?',
    shows:
      'Every trip starts at 10:10. Time differences of 23 December; two notes are left over from July. The one number comes from all 17 notes at once: 0 means that all agree.',
    paper:
      'the smallest eigenvalue of the normalized Laplacian of a connected gain graph is 0 exactly when the graph is balanced.',
    title: 'Normalized Laplacians for gain graphs',
    authors: ['M. Rajesh Kannan', 'Navish Kumar', 'Shivaramakrishna Pragada'],
    venue: 'American Journal of Combinatorics, 2022',
    links: [['arXiv', 'https://arxiv.org/abs/2009.13788']],
  },
  {
    id: 'spectral-bounds',
    ask: 'How many cities must you leave out until all clocks agree?',
    shows:
      'Eight of the 21 notes are wrong by three hours. One number from all notes, 2.06, says at once: at least 3 cities must go. So 29 ways need no trying.',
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
    ask: 'What do people who post hate write about, and what do those who answer them?',
    shows:
      'The paler a word, the rarer it is on that side than on the other. Read off Figure 6 of the group’s 2018 preprint on the same subject.',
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
