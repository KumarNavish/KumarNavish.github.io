import { opened } from './open.mjs';
/** The words of the site. The build writes them into index.html, so that they can be read without JavaScript. */
export const site = 'https://kumarnavish.github.io/';
export const name = 'Navish Kumar';
export const role = 'PhD student in machine learning, University of Basel';
export const group = 'Optimization of Machine Learning Systems group, with Aurelien Lucchi. Before that, IIT Kharagpur.';
export const question = 'How little of a neural network can you keep, and still be sure of what it will do?';
export const email = 'navish.kumar@unibas.ch';
export const profiles = [
  ['Google Scholar', 'https://scholar.google.com/citations?user=BFCHfngAAAAJ'],
  ['GitHub', 'https://github.com/KumarNavish'],
  ['University profile', 'https://dmi.unibas.ch/de/personen/navish-kumar/'],
];

/**
 * Current work. A project with `data` (a file or folder in data/) can be opened; one without is a question only.
 * key: the letter of the elements of its page; slot: the number of its place on the home page. The last two are opened by open.mjs.
 */
export const projects = [
  {
    id: 'distillation',
    data: 'distillation.json',
    key: 'd',
    slot: '',
    tile: 'assets/works/distillation.webp',
    question: 'What can you throw away when a large model teaches a small one?',
    caption: '160 gaps in sentences, 160 still known',
    steps: ['What the teacher knows', 'What gets saved', 'At another temperature', 'One more number'],
  },
  {
    id: 'majority',
    data: 'majority.json',
    key: 'm',
    slot: '2',
    tile: 'assets/works/majority.webp',
    question: 'How many votes must change before a majority can be trusted?',
    caption: '500 questions, three models',
    steps: ['Three answers, one print', 'One question', 'Better teamwork', 'Votes that must change'],
  },
  { id: 'memory', question: 'What do memorised examples still teach?', ...opened.memory },
  { id: 'drift', question: 'How far has a class moved while the network kept learning?', ...opened.drift },
];

/** Published papers. ask: the question; shows: what the picture beside it shows. */
export const papers = [
  {
    id: 'natural-gradient',
    ask: 'When does learning a belief, instead of one answer, provably converge?',
    shows:
      'Each print is a classifier drawn from the belief. The rate is proven to be exponential if, as here, the loss is strongly convex and smooth, the spread bounded and the steps small.',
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
    ask: 'Can the streets around a door tell how long a delivery will take?',
    shows:
      'Ink: chance of a planned Amazon stop over 2.5 minutes, read off Figure 1, about ±0.03. Red: urban, blue: residential. Streets © OpenStreetMap contributors, Overture Maps Foundation.',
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
    ask: 'How can one number tell whether all the angles in a network fit together?',
    shows:
      'The smallest eigenvalue of the normalized Laplacian is 0 exactly when the angles around every cycle add up to full turns. Against an arrow an angle counts as minus. Turn a dial.',
    title: 'Normalized Laplacians for gain graphs',
    authors: ['M. Rajesh Kannan', 'Navish Kumar', 'Shivaramakrishna Pragada'],
    venue: 'American Journal of Combinatorics, 2022',
    links: [['arXiv', 'https://arxiv.org/abs/2009.13788']],
  },
  {
    id: 'spectral-bounds',
    ask: 'How much of a network must go before the rest fits together?',
    shows:
      'The smallest eigenvalue is never larger than the number of points that must go before the angles around every remaining cycle add up to full turns. Turn a dial.',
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
    ask: 'How do people who post hate and people who answer it differ in their words?',
    shows:
      'Eleven topics that differ clearly. The side that uses a topic more prints it in full, the other in proportion. Read off Figure 6 of the group’s 2018 preprint on the same subject.',
    title: 'Interaction dynamics between hate and counter users on Twitter',
    authors: ['Binny Mathew', 'Navish Kumar', 'Pawan Goyal', 'Animesh Mukherjee'],
    venue: 'Proceedings of the 7th ACM IKDD CoDS and 25th COMAD, pages 116–124, 2020',
    links: [['DOI', 'https://doi.org/10.1145/3371158.3371172']],
  },
];

export const built = [
  {
    id: 'safepin',
    title: 'SafePin',
    text: 'For someone about to set out: enter a start and a destination, and it says which road closures and caution zones lie on the way, how safe the trip is and how sure it is of that.',
    links: [['Try it', 'https://huggingface.co/spaces/Navish/SafePin']],
  },
  {
    id: 'cl-plo',
    title: 'CL-PLO',
    text: 'For someone who runs a portfolio model: it keeps training the model on new market days while replaying past crises, so that the update does not wipe out what those taught it.',
    links: [
      ['Try it', 'https://kumarnavish.github.io/CL-PLO/'],
      ['Code', 'https://github.com/KumarNavish/CL-PLO'],
    ],
  },
];

/** The years from the first to the last: where, and in the column of its year every work, by the id of its project, paper or tool. */
export const years = [2017, 2026];
export const places = [
  { from: 2017, to: 2022, name: 'IIT Kharagpur', what: 'BSc and MSc in Economics' },
  { from: 2022, name: 'University of Basel', what: 'PhD in machine learning, with Aurelien Lucchi' },
];
export const works = [
  [2020, 'interaction-dynamics', 'Hate speech online'],
  [2021, 'spectral-bounds', 'Eigenvalue bounds'],
  [2022, 'gain-graphs', 'Gain graphs'],
  [2022, 'urban-microregions', 'City deliveries'],
  [2025, 'natural-gradient', 'Variational inference'],
  [2026, 'distillation', 'Distillation'],
  [2026, 'majority', 'Majority voting'],
  [2026, 'memory', 'Memorised examples'],
  [2026, 'drift', 'Class drift'],
  [2026, 'safepin', 'Safer trips'],
  [2026, 'cl-plo', 'A portfolio model'],
];
