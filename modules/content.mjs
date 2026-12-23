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
    keep: 'A photo known by heart teaches almost nothing. Then change the view.', ...memory },
  { id: 'drift', question: 'An AI has learned new things. Where did pizza go?',
    keep: 'With few old photos, trust them partly and borrow from the rest.', ...drift },
  {
    id: 'majority',
    data: 'majority.json',
    key: 'm',
    tile: 'assets/works/majority.webp',
    question: 'Can a vote make three unsure AIs safe?',
    keep: 'Different mistakes help only so far. We can calculate what is missing.',
    caption: 'We asked three AIs 160 questions. Here is what most of them said.',
    small: 'Dark is right, red is wrong. White means that all three gave different answers.',
    turn: '<button type="button" id="m-turn" class="turn">Correct the cups. Left and right: the wish; up and down: the mistakes</button>',
    about: 'People often ask several AIs and act when most of them agree. The usual advice to make this safer is to use AIs that make different mistakes. But how far can that help? I study when different mistakes are enough, and what is needed when they are not.',
    fresh: 'You say how many questions need an answer, and how many of the answers may be wrong. From test questions with known answers, the work then finds the smallest number of single answers that must be corrected, over all the ways in which these answers could meet in a vote. If this number is above zero, different mistakes can never be enough.',
    now: 'From test questions with known answers, we can tell beforehand if different mistakes can make a group of AIs safe enough. If they cannot, we know how many answers must become better.',
    says: 'For voters with fixed answer frequencies, the least number of changed votes that lets some dependence between them meet a target for answered questions and for errors is the value of a small linear program, and a real way to vote always attains it.',
    measured: [
      'The children, their cups and the rule of the cups are an example, not advice. The blue line on a cup marks the right amount.',
      'In the example, each of three AIs is wrong for 10 of 20 children, which makes 30 wrong cups. If 18 children get the right amount, each of them has at most one wrong cup, and the other two children have at most three each. So only 18 + 6 = 24 wrong cups have a place, and 6 must be corrected.',
      'The real answers come from three open AI models. We asked each of them 160 questions, 32 times each. They follow another rule than the children: a mistake cannot move to another question. How often an AI gives an answer to a question stays as it was, and only which answers meet in one vote may change. The limits are our choice: at least 90 in 100 questions are answered, and at most 5 in 100 of the given answers are wrong. For this at least 8.5 answers must be corrected in 160 questions, on average over all rounds. In the film each cup is the vote on one question, in one round. In the film’s round 146 questions are answered even without corrections, and 15 of these answers are wrong. At most 7 may be wrong, because 5 in 100 of 146 is 7.3. After eight corrections 7 are wrong.',
      '“Enough” means in the best case: the mistakes would have to fall together in the best possible way.',
      'On 3,100 harder questions, at least 3 answers in every 10 questions must be corrected to answer 70 in 100, again with at most 5 in 100 of the answers wrong.',
      'In “Your turn” the smallest number is counted anew for every wish.',
    ],
    research:
      'When are different mistakes enough to make a vote of AIs safe?',
  },
  {
    id: 'distillation',
    data: 'distillation.json',
    key: 'd',
    tile: 'assets/works/distillation.webp',
    question: 'What is lost when a large AI teaches a small one?',
    keep: 'A second number tells the small AI what one number hides.',
    caption: '160 sentences without their last word. A large AI guesses what comes next.',
    small: 'A larger word is more likely. Red stands for all other words together.',
    turn: '<button type="button" id="d-turn" class="turn">Second number on or off. Up and down: how many words share the red strip</button>',
    about: 'A small AI that runs on a phone learns by copying a large one. It copies how likely every next word is. There are about 150,000 words, and storing a chance for each of them costs too much. So people keep a short note: the four likeliest words, and one number for all others together. The small AI may later be used in a more careful way, so that it mostly says the likely words. I ask what the note still tells it then.',
    fresh: 'I can say exactly what a note leaves open. With one number for all other words, ten words or many thousands may share it, and the note looks the same. The limits I give are exact: no smaller range would hold for every AI, and nothing outside them fits the note. A second number, taken at another setting, tells among about how many words it is shared. At the two settings of the note nothing stays open then, and between them much less.',
    now: 'We can save a short note once and know, for every word, how wrong it can be before we teach the small AI. The small AI then copies the large one better, but it predicts real text slightly worse. And most of the second number can be guessed from the four words, without storing it.',
    says: 'The top four probabilities and one tail mass bound the tail mass at any other temperature between two sharp ends: a tail concentrated at the size of the fourth word, and a uniform one. A second mass at another temperature fixes the sum of squares, and so the effective number of tail words, and shrinks this interval by about 80% in three model families, with no violation in 2.36 million checks. Most of this gain can be had by predicting the second number from the top four. The match with the large model gets better, but the prediction of real text slightly worse.',
    measured: [
      'The chances come from one open AI model. What we call words are words and pieces of words: this AI has about 150,000 of them. The length of a strip is its chance, so “week 12” means 12 times in 100. In the film, “She called her mother every …” is one of the 160 sentences, and the four words and the 67 are real.',
      'The two large AIs are examples. They are the two ends of what fits the note: other words as large as the fourth one, or all 151,932 equally small. The ten words on the red pieces are made up. The real AI lies between them: when it is careful, other words come 17 times in 100. This is the second number itself, so nothing has to be guessed at this setting.',
      'Chat programs call this setting “temperature”. Here daring is 2 and careful is 1. From 2 to 1 every chance is multiplied by itself, and then all are shrunk to 100 in 100 again.',
      '“Shared by about 10 words” means: the red strip behaves as if 10 equally likely words shared it.',
      'The 160 lines show a setting between the two, 1.2, one line for each real sentence. There one number leaves 69 in 100 open on average, and two leave 15. What the large AI really says lies inside every line. Other AIs would give other numbers. That the small AI copies the large one better was tested in the paper, not in this film.',
      'In “Your turn” the setting is half way, 1.5. All other words are equally large, except when you pull against the second number. The second number is that of the strip you have set. The blue line shows exactly what fits the note.',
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
    turn: '<button type="button" id="n-turn" class="turn">Let the ball go. Up, down: start further back or nearer. S: the usual measure</button>',
    about: 'An AI should be able to say how sure it is. One way is to learn a whole crowd of possible answers instead of a single one: if the crowd agrees, the AI can be sure. A fast method for this has worked well in practice for years. But there was a gap between practice and proof. The general promises for it were slow, and the fast ones were for other methods or for special cases.',
    fresh: 'The crowd is described by its middle and its spread. The spread is usually squared, and then the ground on which the learning runs downhill is not a bowl. With the plain spread it is one. That was known before. New is our proof for the fast method itself, when it takes its steps in the plain spread: every round closes at least a fixed share of what is left.',
    now: 'For simple models, we can say before learning starts how many rounds it takes at most, and that every start leads to the same answer. So we can trust that the AI is as sure as this method can make it, and not stuck half way. The proof does not cover large AIs like those that write or talk. In the tests of the paper it was about as good as the best known fast method, and better than a third one.',
    measured: [
      'The promise holds for models whose loss has a single valley, curved everywhere, neither too little nor too much (strongly convex and smooth), for a crowd with a Gaussian shape, for a spread that stays within bounds, and for small steps. Forecasts like the one here, a simple yes or no model that is kept from growing too sure, are of this kind.',
      'The wedding is an example. The 14 days are real: Seattle, 13 to 26 April 2014 (NOAA), with rain on nine of them. Each forecaster is one number, its chance of rain. Real AIs have millions of numbers, and the ground then has as many directions.',
      'The ground is worked out, not drawn: its height is what the method makes small, for exactly these 14 days. It is 0 at the lowest place, and a ball has arrived when 0.01 is left. In the film you see spreads from 0.2 to 8. How far back a ball lies shows its spread, and in the picture with the usual measure the square of it.',
      'Every run is the algorithm of the paper, round by round. The promise is Theorem 2 of the paper, with the constants for these 14 days and for this start, and the step size from its Appendix C.5. It is careful: in the 160 runs no ball needed more than 9 in 100 of the promised rounds.',
      'A start with a large spread must take smaller steps, so its promise is longer. All starts lead to the same lowest place, where 135 of the 160 say rain. A run stops when it is close enough, and there from 129 to 139 of them say so.',
    ],
    ask: 'When does an AI know how sure to be?',
    keep: 'For simple models, we can promise how long learning takes.',
    caption: '160 forecasts for one day, before and after learning from 60 days.',
    paper:
      'With the covariance written as V = CC\u1d40, the variational objective is jointly strongly convex in (m, C), though not in (m, V). We prove that square-root natural-gradient variational inference with a Gaussian then converges exponentially fast, for a strongly convex, smooth loss, bounded iterates and small steps.',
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
    fresh: 'We divided the cities into small six-sided areas, each about 300 metres wide. For every area we counted 674 kinds of things that a free map shows, such as parking places, blocks of flats and types of road. From these counts and the planned times of the stops, a computer learned to say how long stops take in areas that it had not seen. In five cities, it explained 55 in 100 of the differences between areas.',
    now: 'Before a van drives, a planner can see where stops will probably take long, also in areas without delivery records. The map is often right, but not always. So a day can be planned that fits, or a cargo bike can be tried there. If bikes are really faster was not answered in this paper: the comparison was still going on.',
    measured: [
      'The two large areas are examples. Their streets are real, but we drew the houses, cars and parking places. The two stops, of 1:03 and 4:22 minutes, are examples too. The counts beside the areas are counts of what you see there.',
      'A long stop takes more than 2½ minutes. Its share in each area of Boston, and the kind of each area, are read from Figure 1 of the paper, the share within about 3 in 100. Areas near 30 in 100 are nearly white.',
      'The two kinds in Boston were found from the map alone, by grouping areas with similar counts. No times were used for this. It is a separate, simpler step than the computer that learned from planned times. A typical stop is the middle one: half of the stops there are shorter and half are longer. All times are those that a delivery company planned for its stops, for parking, unloading and walking. Nobody measured them on the street. Driving between stops is not counted.',
      'The map and the planned times agree in 538 of the 795 areas of Boston, about two of three. Agree means: red on the map and more than 30 in 100 long stops, or blue and not more. Of the areas with many long stops, 61 in 100 are red on the map, and of the others 73 in 100 are blue. If all areas were called blue, 58 in 100 would be right.',
      'The study used 9,184 routes of vans in five US cities, and no routes of bikes. The 55 in 100 belongs to the computer that learned, not to the two groups of Boston in the film. It was tested on 1,197 areas with 35,442 deliveries, always on areas that it had not learned from. The streets come from OpenStreetMap and Overture Maps.',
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
    about: 'Some things can only be known by comparing two at a time: the time in two cities, the price of two currencies, or where a robot stands before and after a turn. Each comparison is a note, and some notes may be wrong. One sees it on a round trip: back at the start, something does not fit. But there can be far more round trips than anybody can check.',
    fresh: 'We let every city set its clock as it likes, so that all notes fit as well as they can. What still does not fit is one number. An older number was already known to be 0 exactly when every round trip fits, but it can grow with the number of notes. Ours is divided by how many notes each city has. We proved that it is still 0 exactly when every round trip fits, for any cities joined by notes and for any difference between two clocks. And it always lies between 0 and 2, so small and large networks can be compared.',
    now: 'We can know that all round trips fit without following a single one. If the number is above 0, at least one round trip does not fit, however the clocks are set.',
    measured: [
      'The time differences are those of 23 December. Two notes still show the difference in July, and so they are wrong today. The trip starts at the time it is in Basel now, and flying takes no time here.',
      'The red on a line is how much its note does not fit the two clocks at its ends. When a clock is turned, one line gets as much as the other loses. So along a round trip the red, added up in one direction, stays exactly what the watch is wrong at home. If the clocks are turned too far, there is more red, in both directions.',
      'With 20 minutes on each of the three lines, every note is wrong by 10 degrees on the face of a clock. The number is then 1 minus the cosine of 10 degrees, which is 0.015.',
      'The older number is the smallest eigenvalue of the gain Laplacian, named after the matrix it comes from. The same division was known before for plain networks and for quarter turns. The paper does it for every angle.',
      'In general the number is the smallest mismatch that is left over all notes together. Each city may set its clock freely, and some cities may weigh a little more in the sum than others. It is worked out anew for every picture.',
      'Before the first note is corrected, 80 of the 160 round trips are wrong; after it, 41. A round trip visits no city twice, and its direction does not count.',
      'Only the place of the hands on a face with twelve hours counts, so 12 hours more or less make no difference. And 0 means that the notes fit each other. If all notes of one city are changed alike, they still do.',
    ],
    ask: 'Do all these clocks agree?',
    keep: 'One number is zero only when every round trip fits.',
    caption: '160 round trips with a watch. After 80 of them, the watch is wrong.',
    paper:
'All eigenvalues of the normalized Laplacian of a gain graph, with gains on the unit circle, lie between 0 and 2, and for a connected graph the smallest is 0 exactly when the graph is balanced.',
    title: 'Normalized Laplacians for gain graphs',
    authors: ['M. Rajesh Kannan', 'Navish Kumar', 'Shivaramakrishna Pragada'],
    venue: 'American Journal of Combinatorics, 2022',
    links: [['arXiv', 'https://arxiv.org/abs/2009.13788']],
  },
  {
    id: 'spectral-bounds',
    key: 'l',
    turn: '<button type="button" id="l-turn" class="turn">Send this guest out, or bring the guest back. Up and down: another guest. P: another party</button>',
    about: 'Often we know things only by comparing two at a time: who came first, how far a robot has turned, which way a photo was taken. Some of these comparisons are wrong. How many of the things must we leave out until the others fit together? To find the fewest, one would have to try all choices, and with 60 guests there are already more than a billion billion.',
    fresh: 'We proved that one number, quick to compute, is never larger than this fewest. Such a limit was known for simpler comparisons: only the same or opposite, or only quarter turns. Ours holds for every angle, so also for the hands of a clock. One can see why: a guest who leaves lowers the number by 1 at most, and when all agree it is 0. We also proved many limits for the number itself, for example from how many lines each guest has.',
    now: 'If the number is 2.06, at least 3 guests must leave. This is certain without trying a single choice. Whoever finds three that are enough can stop looking for two.',
    measured: [
      'The parties are made up. In the film, 8 of the 21 statements are wrong by three hours. A line is redder when more of its groups of three do not fit.',
      'The number is the smallest mismatch that is left over all 21 statements together. Each guest may shift their own time, and some guests may weigh a little more in the sum than others. It is computed for every picture, and the table stands exactly that high. The stair has steps of exactly 1.',
      'The paper proves the limit in one step for all guests who leave. The film shows it guest by guest. Why at most 1: take the best weights and shifts of the others, and give the guest who left the weight 0. Then only the lines to this guest are added, each by the weight at its other end, and all weights together are 1. When a guest leaves, the number can also stay or rise.',
      'In each of the 160 parties, one to four of seven guests are wrong, and a statement about any of them is wrong with a chance of 80 in 100. We tried all 128 choices for each. The number was never higher than the fewest, and rounded up it was exactly the fewest in 102 parties. In the other 58 it promised less than was needed.',
      'Hours are read on the face of a clock with twelve hours, so 12 hours more or less make no difference.',
    ],
    ask: 'At least how many of these guests are wrong?',
    keep: 'One quick number proves at least how many are wrong.',
    caption: 'Seven guests say who came when. Red: three that do not fit together.',
    paper:
      'The smallest eigenvalue of the gain Laplacian is at most the frustration number, the fewest vertices whose removal leaves a balanced graph. Further bounds for its extremal eigenvalues use the gains, edges, degrees and average 2-degrees.',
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
    turn: '<button type="button" id="w-turn" class="turn">Hang this word up, or take it down. Up and down: another word</button>',
    about: 'Social networks often delete hateful posts, or block the people who write them. Another way is to answer them. But who would do that? We collected Twitter users who post hate and users who answer it, and asked if their words and their activity tell the two groups apart.',
    fresh: 'As far as we know, this was the first study that compares the two groups. For it we collected 1,290 answers to 558 hateful tweets, by 1,239 people who answered and 548 who posted. The two groups write differently. Those who post hate swear more, and write more about envy. Those who answer write more about government, law, leaders and religion.',
    now: 'From words and activity together, a program tells the two groups apart in 78 of 100 cases, when both groups are equally large. This could help a network to find people who may answer, and to support them. That was not tested yet. In the other 22 cases the program is wrong. It can give a hint about a group, and it must never be a verdict on a person.',
    measured: [
      'How often each group writes about the 11 topics is read from Figure 6 of our 2018 preprint on the same subject. They are the topics that its text names as clearly different and that the figure shows. The text also names two that the figure does not show: those who post hate write more about ugliness, and also with more good feelings.',
      'The figure has 16 more topics, which are left out here. Among them, those who answer write more about politics, anger and disgust, and those who post hate write more about violence, death and cheerfulness.',
      'The 78 in 100 are the accuracy of the best of seven programs in the preprint. It was tested on people whom it had not seen, as many from one group as from the other, so guessing would be right in 50. It used all words, 200 topics, feelings, and the activity of an account, such as tweets and followers per day. Without the activity it was right in 79.',
      'The beam is a simple example. It is not the program that was right in 78 of 100 cases. Every word weighs the same. It hangs at the logarithm of how many times as often one group writes about the topic. So the beam multiplies these numbers, as if every topic counted by itself. It stands level if a word is equally common in both groups.',
      'The new person in the film is made up, and so are the words this person writes. A beam that leans to one side shows what is more common in a group. It cannot tell what one person thinks or does.',
      'In the crowds, each figure stands for one user in the collection. The 100 people stand for the share of right answers. Which of them are pale is chosen by chance. The covered post and the answers are drawings, and no real post is shown.',
    ],
    ask: 'Can writing show who speaks up against hate?',
    keep: 'Writing helps tell those who answer hate from those who post it.',
    caption: '11 topics. Blue: people who answer hate. Red: people who post it.',
    paper:
      'words, activity and personality of the users who post hate and of those who counter it, compared on 1,290 replies to 558 hateful tweets. A classifier separates the two groups of accounts with an accuracy of 78% on a balanced test set.',
    title: 'Interaction dynamics between hate and counter users on Twitter',
    authors: ['Binny Mathew', 'Navish Kumar', 'Pawan Goyal', 'Animesh Mukherjee'],
    venue: 'Proceedings of the 7th ACM IKDD CoDS and 25th COMAD, pages 116–124, 2020',
    links: [
      ['DOI', 'https://doi.org/10.1145/3371158.3371172'],
      ['Preprint of 2018, arXiv', 'https://arxiv.org/abs/1812.02712'],
    ],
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
