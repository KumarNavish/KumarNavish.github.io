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

/** The sentences with a blank. The pair has nearly the same record. Each has its file in data/distillation/. */
export const sentences = {
  mathematics: 'The most beautiful thing about mathematics is its',
  head: 'The head was found in its original context a few',
  hit: 'It was also a hit in Latin America, reaching number one in',
  leaves: 'The number of leaves per individual varies from about three to',
  cup: "He was in goal again for United's League Cup",
};
export const single = ['mathematics', 'head', 'hit', 'leaves'];
export const pair = ['leaves', 'cup'];

/**
 * Current work. A project with `data` (a file or folder in data/) can be opened; one without is a question only.
 */
export const projects = [
  {
    id: 'distillation',
    data: 'distillation',
    question: 'What can you throw away when a large model teaches a small one?',
    caption: `${sentences.mathematics} <span class="gap">&nbsp;</span>`,
    steps: ['Everything it knows', 'What gets saved', 'Two sentences, one record', 'One more number'],
  },
  {
    id: 'majority',
    data: 'majority.json',
    question: 'How many votes must change before a majority can be trusted?',
    caption: 'Three models, 500 questions',
    steps: ['Three models, one exam', 'One question', 'Better teamwork', 'Votes that must change'],
  },
  { id: 'memory', data: null, question: 'What do memorised examples still teach?' },
  { id: 'drift', data: null, question: 'How far has a class moved while the network kept learning?' },
];

/** Published papers. ask: the question; shows: what the picture beside it shows. */
export const papers = [
  {
    id: 'natural-gradient',
    ask: 'When does learning a belief, instead of one answer, provably converge?',
    shows:
      'The paper proves an exponential rate when, as here, the loss is strongly convex and smooth, the spread of the belief stays bounded and the steps are small enough. Drag a flower.',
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
      'Each hexagon is a piece of Boston, filled by the chance that a planned Amazon stop takes over 2.5 minutes. Read off Figure 1 of the paper, about ±0.03.',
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
      'The smallest eigenvalue of the normalized Laplacian is 0 exactly when the angles around every cycle add up to full turns; against an arrow, an angle counts as minus. Turn a dial.',
    title: 'Normalized Laplacians for gain graphs',
    authors: ['M. Rajesh Kannan', 'Navish Kumar', 'Shivaramakrishna Pragada'],
    venue: 'American Journal of Combinatorics, 2022',
    links: [['arXiv', 'https://arxiv.org/abs/2009.13788']],
  },
  {
    id: 'spectral-bounds',
    ask: 'How much of a network must go before the rest fits together?',
    shows:
      'The smallest eigenvalue is never larger than the number of vertices that must go, here in red, before every cycle adds up to full turns. Turn a dial, or tap it to cut the link.',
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
      'Eleven topics that differ clearly. In each row the side that uses it more sets the full size. Read off Figure 6 of the group’s 2018 preprint on the same subject.',
    title: 'Interaction dynamics between hate and counter users on Twitter',
    authors: ['Binny Mathew', 'Navish Kumar', 'Pawan Goyal', 'Animesh Mukherjee'],
    venue: 'Proceedings of the 7th ACM IKDD CoDS and 25th COMAD, pages 116–124, 2020',
    links: [['DOI', 'https://doi.org/10.1145/3371158.3371172']],
  },
];

export const built = [
  {
    title: 'SafePin',
    text: 'For someone about to set out: enter a start and a destination, and it says which road closures and caution zones lie on the way, how safe the trip is and how sure it is of that.',
    links: [['Try it', 'https://huggingface.co/spaces/Navish/SafePin']],
  },
  {
    title: 'CL-PLO',
    text: 'For someone who runs a portfolio model: it keeps training the model on new market days while replaying past crises, so that the update does not wipe out what those taught it.',
    links: [
      ['Try it', 'https://kumarnavish.github.io/CL-PLO/'],
      ['Code', 'https://github.com/KumarNavish/CL-PLO'],
    ],
  },
];

export const background = [
  [
    'since 2022',
    'University of Basel',
    'PhD in Mathematics and Computer Science, in the Optimization of Machine Learning Systems group, with Aurelien Lucchi and Volker Roth',
  ],
  ['2017–2022', 'IIT Kharagpur', 'Integrated BSc and MSc in Economics'],
  [
    '2019–2022',
    'Research stays',
    'ETH Zürich, Aalto University, IT University of Copenhagen, Kyushu University, University of Bergen, and the Institute of Mathematical Sciences, Chennai',
  ],
];
