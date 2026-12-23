import { memory } from './memory-words.mjs';
import { drift } from './drift-words.mjs';
/** The words of the site. The build writes them into index.html, so that they can be read without JavaScript. */
export const site = 'https://kumarnavish.github.io/';
export const name = 'Navish Kumar';
export const role = 'PhD student in machine learning, University of Basel';
export const group = 'Optimization of Machine Learning Systems group, with Aurelien Lucchi. Before that, IIT Kharagpur.';
export const question = 'I study how AI learns, why it forgets, and when we can trust its answers.';
/** For somebody who knows nothing. The number is that of the films below. */
export const before = 'Nine short films explain my work. Each takes less than a minute, and you need no prior knowledge.';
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
  { id: 'memory', question: 'Why does an AI forget birds it practises every day?',
    keep: 'A photo known by heart teaches nothing. Then change the view.', ...memory },
  { id: 'drift', question: 'An AI has learned new things. Where did pizza go?',
    keep: 'A few old photos are enough, if you trust them only partly.', ...drift },
  {
    id: 'majority',
    data: 'majority.json',
    key: 'm',
    tile: 'assets/works/majority.webp',
    question: 'Can a vote make three unsure AIs safe?',
    keep: 'Variety only moves mistakes. We can calculate how many must be corrected.',
    caption: 'We asked three AIs 160 questions. Here is what most of them said.',
    small: 'Dark is right, red is wrong. White means that all three gave different answers.',
    turn: '<button type="button" id="m-turn" class="turn">Correct the cups. Left and right: the wish; up and down: the mistakes</button>',
    about: 'People often ask several AIs and act when most of them agree. The usual advice to make this safer is to use AIs that make different mistakes. But how far can that help? I study when it is enough, and what is needed when it is not.',
    fresh: 'You say how many questions need an answer, and how many of the answers may be wrong. The work then finds the smallest number of single answers that must be corrected, over all the ways in which the mistakes could fall together. If this number is above zero, no variety can be enough.',
    now: 'We can tell beforehand if more variety can make a group of AIs safe enough. If it cannot, we know how many answers must become better.',
    says: 'For voters with fixed answer frequencies, the least number of changed votes that lets some dependence between them meet a target for answered questions and for errors is the value of a small linear program, and a real way to vote always attains it.',
    measured: [
      'The children, their cups and the rule of the cups are an example, not advice. The blue line on a cup marks the right amount.',
      'In the example, each of three AIs is wrong for 10 of 20 children, which makes 30 wrong cups. If 18 children get the right amount, each of them has at most one wrong cup, and the other two children have at most three each. So only 18 + 6 = 24 wrong cups have a place, and 6 must be corrected.',
      'The real answers come from three open AI models. We asked each of them 160 questions, 32 times each. How often an AI gives an answer to a question stays as it was. Only which answers meet in one vote is free. To answer at least 90 in 100 questions, with at most 5 in 100 of the answers wrong, at least 8.5 answers must be corrected in 160 questions, on average over all rounds. You see one round, where it takes eight.',
      'On 3,100 harder questions, at least 3 answers in every 10 questions must be corrected to answer 70 in 100, again with at most 5 in 100 wrong.',
      'In “Your turn” the smallest number is counted anew for every wish.',
    ],
    research:
      'When is variety enough to make a vote of AIs safe?',
  },
  {
    id: 'distillation',
    data: 'distillation.json',
    key: 'd',
    tile: 'assets/works/distillation.webp',
    question: 'What is lost when a large AI teaches a small one?',
    keep: 'Two numbers tell the small AI how many words it cannot see.',
    caption: '160 sentences without their last word. A large AI guesses what comes next.',
    small: 'A larger word is more likely. Red stands for all other words together.',
    turn: '<button type="button" id="d-turn" class="turn">Second number on or off. Up, down: how many words. C, D: careful, daring</button>',
    about: 'AIs that run on a phone are taught by large ones. For every next word, a large AI gives a chance to about 150,000 words. Nobody can store that for millions of words. So people keep a short note: the four likeliest words, and one number for all others together. I ask what such a note really tells once the AI is set to be more careful or more daring.',
    fresh: 'I can say exactly what a note leaves open at every setting. With one number for all other words, a few or thousands of words may share it, and the note looks the same. A second number, taken at another setting, tells how many words share it. Then almost nothing stays open.',
    now: 'We can save a short note once and use it at many settings. For each word we know how wrong the note can be, before we teach the small AI.',
    says: 'The top four probabilities and one tail mass bound the tail mass at any other temperature between two sharp ends: a tail concentrated at the size of the fourth word, and a uniform one. A second mass at another temperature fixes the sum of squares, and so the effective number of tail words, and shrinks this interval by about 80% in three model families, with no violation in 2.36 million checks. Most of this gain can be had by predicting the second number from the top four. The match with the large model gets better, but the prediction of real text slightly worse.',
    measured: [
      'The chances come from one open AI model. The length of a strip is its chance. In the film, “She called her mother every …” is one of the 160 sentences, and the four words and the 67 are real.',
      'The two large AIs are examples. They are the two ends of what fits the note: other words as large as the fourth one, or all 151,932 equally small. The ten words on the red pieces are made up. The real AI lies between them, at 17 in 100 when careful.',
      'Chat programs call this setting “temperature”. Here daring is 2 and careful is 1. From 2 to 1 every chance is multiplied by itself, and then all are shrunk to 100 in 100 again.',
      'The 160 lines show the setting 1.2. One number leaves 69 in 100 open on average, two leave 15. What is true lies inside every time. Other AIs would give other numbers.',
      'In “Your turn” all other words are equally large, except when you pull against the second number. The blue line shows exactly what fits the note at this setting.',
    ],
    research:
      'How much must a small AI know about a large one to learn from it?',
  },
];

/** Published papers. ask: the question; caption: above the sheet of cards; paper: what it shows, in the words of the paper. */
export const papers = [
  {
    id: 'natural-gradient',
    key: 'n',
    turn: '<button type="button" id="n-turn" class="turn">Rain or dry that morning. Up and down: another morning</button>',
    about: 'An AI should be able to say how sure it is. One way is to learn many possible answers instead of a single one, like the 160 forecasters here. A fast method for this worked well in practice, but it was hard to prove that it always finds the best result. We proved it for one form of the method, under clear conditions, and showed that it gets there fast.',
    measured: [
      'The weather is from Seattle in 2015 (NOAA). The 160 forecasters are copies of one model. Before learning, 144 of them say between 6 and 95%. After 60 days they say between 47 and 79%. The forecast is the middle of the 160, made each evening from the 60 days before.',
      '“Your turn” learns in the same way from only two things: whether it rained the day before, and the day before that. 14 days are few, so the 160 still disagree. Real forecasts use far more. The days you tap are not sent or saved.',
    ],
    ask: 'What does a 62% chance of rain mean?',
    keep: 'On 100 days with this forecast, it should rain on about 62.',
    caption: '160 forecasts for one day, before and after learning from 60 days.',
    paper:
      'Square-root natural-gradient variational inference converges exponentially fast for a strongly convex, smooth loss, bounded spread and small steps.',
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
    about: 'Delivery drivers spend more than half their day looking for parking and walking to doors. How long this takes differs from street to street, and for most streets nobody has written it down. It matters for the climate too: cargo bikes park more easily, and could replace many vans. But where would it help most? We asked if a map can tell how long a stop takes.',
    fresh: 'We divided the cities into small six-sided areas, each about 300 metres wide. For every area we counted 674 kinds of things that a free map shows, such as parking places, blocks of flats and types of road. From these counts alone, a computer learned to say how long the stops there take, and how much they differ. In 1,197 areas with 35,442 deliveries, it explained 55 in 100 of the differences between areas.',
    now: 'We can estimate where vans lose time before any van has been there, also in areas without delivery records. This is a first step to decide where cargo bikes should take over. The comparison with bikes itself was not finished in this paper.',
    measured: [
      'The two large areas are examples. Their streets are real, but we drew the houses, cars and parking places. The two stops, of 1:03 and 4:22 minutes, are examples too. The counts beside the areas are counts of what you see there.',
      'A long stop takes more than 2½ minutes. Its share in each area of Boston, and the kind of each area, are read from Figure 1 of the paper, the share within about 3 in 100. Areas near 30 in 100 are nearly white.',
      'The two kinds were found from the map alone, by grouping areas with similar counts. A typical stop is the middle one: half of the stops there are shorter and half are longer. The time is the one that was planned for the stop in the delivery data, for parking, unloading and walking. Driving between stops is not counted.',
      'The map is right for many areas, not for all: in Boston, 61 in 100 of the areas with many long stops are red on the map, and 73 in 100 of the others are blue.',
      'The 1,197 areas and 35,442 deliveries were used to test the computer. It was tested on areas that it had not learned from. The streets come from OpenStreetMap and Overture Maps.',
    ],
    line: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    turn: '<a class="map" href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>',
    ask: 'Can a map tell how long a delivery takes?',
    keep: 'A map can tell where stops take long, before anyone drives.',
    caption: '160 of 795 areas in Boston. Red ones have more long stops. © OpenStreetMap',
    paper:
      'counts of 674 OpenStreetMap tags per hexagon (H3, resolution 9) predict the mean and spread of the log service time with natural gradient boosting: mean R² 0.55 in 5-fold validation on 1,197 cells. Clustering the cells of Boston by their tags gives a residential and an urban group with median service times of 95 and 147 seconds.',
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
    about: 'Some things can only be known by comparing two at a time, like the time in two cities. Put together, such comparisons can contradict each other. We studied a number that you can compute from all the comparisons. It is 0 exactly when none of them contradict each other.',
    measured: [
      'The time differences are those of 23 December. Two notes still show the difference in July. The trip starts at the time it is in Basel now, and flying takes no time here.',
      'The number is the smallest mismatch that is left over all notes together. Each city may set its clock freely, and some cities may weigh a little more in the sum than others.',
    ],
    ask: 'Do all these clocks agree?',
    keep: 'If your watch is wrong back home, a note was wrong.',
    caption: '160 round trips with a watch. After 80 of them, the watch is wrong.',
    paper:
      'The smallest eigenvalue of the normalized Laplacian of a connected gain graph is 0 exactly when the graph is balanced.',
    title: 'Normalized Laplacians for gain graphs',
    authors: ['M. Rajesh Kannan', 'Navish Kumar', 'Shivaramakrishna Pragada'],
    venue: 'American Journal of Combinatorics, 2022',
    links: [['arXiv', 'https://arxiv.org/abs/2009.13788']],
  },
  {
    id: 'spectral-bounds',
    key: 'l',
    turn: '<button type="button" id="l-turn" class="turn">Send this guest out, or bring the guest back. Up and down: another guest</button>',
    about: 'The guests compare their arrival two at a time, and some of them are wrong. Such puzzles come up wherever things are known only by comparing them. We proved limits for a number that is quick to compute. One of them says: if the number is 2.06, at least 3 guests must leave before the others agree. So you know the minimum without trying every combination.',
    measured: [
      'The parties are made up. In the film, 8 of the 21 statements are wrong by three hours. A line is redder when more of its groups of three do not fit.',
      'The number is the smallest mismatch that is left over all 21 statements together. Each guest may shift their own time, and some guests may weigh a little more in the sum than others. Removing one guest lowers it by at most 1. It can also rise.',
    ],
    ask: 'How many of these seven guests are wrong?',
    keep: 'You can tell at least how many are wrong, without knowing who.',
    caption: 'Seven guests say who came when. Red: three that do not fit together.',
    paper:
      'The smallest eigenvalue of the gain Laplacian is at most the frustration number, the fewest vertices whose removal leaves a balanced graph.',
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
    about: 'Social networks often block people who post hate. Another way is to answer them. We collected Twitter users who post hate and users who answer them, and compared how the two groups write.',
    measured: [
      'The length of a bar shows how often a group writes about the topic. The values are read from Figure 6 of our 2018 preprint on the same subject.',
    ],
    ask: 'What do people write about when they post hate, or when they answer it?',
    keep: 'Those who post hate swear more. Those who answer mention law more.',
    caption: '11 topics. Blue: people who answer hate. Red: people who post it.',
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
  [2020, 'interaction-dynamics', 'Hate on Twitter', 'social media'],
  [2021, 'spectral-bounds', 'Who is wrong?', 'spectral graph theory'],
  [2022, 'gain-graphs', 'Clocks that agree', 'spectral graph theory'],
  [2022, 'urban-microregions', 'Deliveries', 'city logistics'],
  [2025, 'natural-gradient', 'Chance of rain', 'variational inference'],
  [2026, 'distillation', 'Teaching small AIs', 'distillation'],
  [2026, 'majority', 'AIs that vote', 'majority voting'],
  [2026, 'memory', 'Learning by heart', 'continual learning'],
  [2026, 'drift', 'Forgetting', 'continual learning'],
];
