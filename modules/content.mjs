import { memory } from './memory-words.mjs';
import { drift } from './drift-words.mjs';
/** The words of the site. The build writes them into index.html, so that they can be read without JavaScript. */
export const site = 'https://kumarnavish.github.io/';
export const name = 'Navish Kumar';
export const role = 'PhD student in machine learning, University of Basel';
export const question = 'I study what chatbots and photo apps must keep to remember, to teach, and to be trusted.';
export const email = 'navish.kumar@unibas.ch';
export const profiles = [
  ['Google Scholar', 'https://scholar.google.com/citations?user=BFCHfngAAAAJ'],
  ['GitHub', 'https://github.com/KumarNavish'],
  ['University profile', 'https://dmi.unibas.ch/de/personen/navish-kumar/'],
];

/**
 * hook: what stands under the question on the home page: it makes curious and does not give the answer. At most 16 words, all true in the film.
 * keep: the one sentence to keep from the film: the last thing before "Your turn", and then at the top of it, and on the home page in the place of the hook.
 * Current work. data: a file or folder in data/; key: the letter of the elements of its page; turn: the button that does by keyboard what the hand does; measured: what is exact in the film.
 */
export const projects = [
  { id: 'memory', field: 'Continual learning', question: 'Why does a bird app forget birds it practises every day?',
    hook: 'It knows every photo it practises. Show it another one of the same bird.',
    keep: 'A high cliff between known and new photos says: crop them differently.', ...memory },
  { id: 'drift', field: 'Continual learning', question: 'Why does a photo search lose your pizza after an update?',
    hook: 'It learned 20 new dishes. Now it looks for pizza in the wrong place.',
    keep: 'Trust a kept photo less, the more often it was practised.', ...drift },
  {
    id: 'majority',
    field: 'Majority voting',
    data: 'majority',
    key: 'm',
    question: 'When can you trust the vote of four chatbots?',
    hook: 'There are enough right answers. Wrong ones can be kept from winning. Is it safe?',
    keep: 'Each check can pass alone. Safe means that they pass together.',
    turn: '<div class="wish"><p class="paper-note"><output for="m-wish"><b>13</b> marbles find<br>no place</output></p><p class="printed"><span>none</span><input type="range" id="m-wish" min="0" max="20" value="13" aria-label="Children who must be safe"><span>all 20</span><output for="m-wish">13 children must be safe</output><span class="what-is">Four chatbots say how much medicine each child needs.<br>Blue is right, red is wrong.</span></p></div>',
    about: 'A chatbot can give a wrong answer and sound sure. So people ask several chatbots the same question and take the answer that enough of them give. To make this safer, the usual advice is to use chatbots that make different mistakes. But how far can that help? I study when different mistakes are enough, and what is needed when they are not.',
    fresh: 'You say how many questions need an answer, and how many of these answers may be wrong. From test questions with known answers, the work then finds the smallest number of single answers that must be corrected, over all the ways in which the answers could meet in a vote. The right and the wrong answers must be placed at the same time. Checking them one after the other can say yes where the true answer is no. If we also know how often each two chatbots agree, less stays open.',
    now: 'We can tell beforehand if different mistakes can make a group of chatbots safe enough. If they cannot, we know at least how many answers must be corrected. The count needs test questions with known answers. How often two agree does not show what three do together.',
    says: 'For voters with fixed answer frequencies, the least number of changed votes that lets some dependence between them meet a target for answered questions and for errors is the value of a small linear program, and a real way to vote always attains it. Agreement rates of all pairs shrink the range of what stays possible by 49% on average, for groups of up to five, with no violation in 768 checks.',
    measured: [
      'Mia, the 20 children and the medicine are an example, not advice. All wrong answers name the same wrong amount, which is the hardest case.',
      'Each of the four chatbots is right for 10 of the 20 children: 40 right answers and 40 wrong ones. An answer counts if at least three of the four agree. A child whose chatbots do not agree gets no answer, and must ask a doctor.',
      'Each chatbot has its own hollow in every tray. When marbles move, the answers of a chatbot only change places in its own hollows. So each chatbot stays right for 10 children, and only which answers meet is changed.',
      'A safe child needs three right answers, which makes 39 for 13 children. For each of the other seven, at least two of the four answers must be right, or three wrong ones would meet. That makes 14 more, so 53 right answers are needed. There are 40, and 13 are missing. After the correction, 53 are right and 27 are wrong.',
      '“However different the mistakes are” means: even in the best of all arrangements. A worse one needs more corrections.',
      'In “Your turn” the smallest number is counted for every wish. Here it is always as large as the number of safe children, because each chatbot is right exactly half the time. From 14 children on, the right answers alone are too few as well.',
      'The gold threads stand for how often each two chatbots agree. “About half” was measured in the paper: with these numbers the open range shrinks by 49 in 100 on average, in groups of up to five chatbots.',
      'The glass, the trays and the marbles are computed pictures, not photos.',
    ],
    research:
      'When are different mistakes enough to make a vote of chatbots safe?',
  },
  {
    id: 'distillation',
    field: 'Distillation',
    data: 'distillation.json',
    key: 'd',
    question: 'What does a small chatbot miss when a large one teaches it?',
    hook: 'The large one weighs 150,000 words at once. The small one gets only a short note.',
    keep: 'One more number helps: how often two draws give the same word.',
    turn: '<input type="range" id="d-turn" class="turn" min="0" max="100" value="0" aria-label="How careful the chatbot is">',
    about: 'A chatbot writes one word after another. For every next word it gives each of about 150,000 words a chance. The best chatbots are too large for a phone, so a small one learns to give the same chances as a large one. Storing all these chances costs too much. So people keep a short note: the four likeliest words, and one number for the rest. The small chatbot may later be used in a more careful way, so that it mostly says the likely words. I ask what the note still tells it then.',
    fresh: 'I can say exactly what a note leaves open. With one number for the rest, ten words or many thousands may share it, and the note looks the same. With one number the limits are exact. With two they are safe and very close. A second number, taken at another setting, tells among about how many words the rest is shared. At the two settings of the note nothing stays open then, and between them much less.',
    now: 'We can save a short note once and know, for every next word, how wrong the rest can be before we teach the small chatbot. With a second number, much less must be guessed. The small chatbot then copies the large one better by one of two usual measures, but it predicts real text slightly worse. And most of what the second number gives can be guessed from the four words, without storing it.',
    says: 'The chances of the four likeliest words and the total of the rest at one setting bound the total of the rest at any other setting between two sharp ends: a rest concentrated in words as large as the fourth, and one spread evenly over all words. The total of the rest at a second setting fixes the sum of squares, and so the effective number of words that share it. In three model families this shrinks the open range by about 80% against the number at the daring setting alone, and by 51 to 57% against the number at the careful setting alone, with no violation in 2.36 million checks. Most of this gain can be had by predicting the second number from the four words. The match with the large model gets better by one of two usual measures, and the prediction of real text slightly worse.',
    measured: [
      'The town is measured. The chances come from one open chatbot, and what we call words are words and pieces of words: it has about 150,000 of them. The wood in a block, not its height alone, is its chance, and all blocks together are always the same amount of wood. The 48 likeliest words, and what all the others are worth together, are measured at every place of the marble. How that rest is shared among the thousands of small blocks is drawn as a smooth curve with the right sum at both ends.',
      'Chat programs call the setting “temperature”. Here daring is 2 and careful is 1. From 2 to 1 every chance is multiplied by itself, and then all are brought to 100 in 100 again.',
      'The two towns with tea are an example. Both have 30, 10, 10, 10, and 40 for the rest: in one it is four more words with 10 each, in the other 100,000 equal ones. At careful the rest is exactly 25 in 100 in the first and 0.0013 in the second. Two draws from the rest are the same word 1 time in 4 in the first, and 1 time in 100,000 in the second.',
      'The guess comes from a formula of 13 numbers. On this page it is learned from 32 of our 160 sentences and tried on the others: it says 14 where 17 is true. In the paper it is learned from 32 texts, and on 20 stored sets it explains about 93 in 100 of the differences.',
      'In “Your turn” the blue glass shows exactly what fits the note, by the limits of the paper. With both numbers nothing is left open at daring and at careful. Between them something is, at most 31 in 100 in our sentences. With one number it is up to 94.',
      'The blocks, the paper and the marbles are computed pictures, not photos.',
    ],
    research:
      'How much must a small chatbot know about a large one to learn from it?',
  },
];

/** Published papers. ask: the question; paper: what it shows, in the words of the paper. */
export const papers = [
  {
    id: 'natural-gradient',
    key: 'n',
    turn: '<button type="button" id="n-learn" class="turn pull">Let them learn. Left and right: fewer or more rounds</button><button type="button" id="n-turn" class="turn">Another start. Left and right: a drier or rainier one</button>',
    about: 'A weather program gives a chance of rain. To see how sure it is, one can ask a whole crowd of versions of it: where they agree, it is sure. The crowd learns from past days, round after round, until it fits them. A fast method for this has worked well in practice for years. But how many rounds does it need at most? The general promises for this method were slow, and the fast ones were for other methods or for special cases.',
    fresh: 'In every round, something pulls the crowd towards the answers that fit the past days best. Usually one measures how far the answers spread by the square of the spread. Then the pull can be weak although much is still wrong, and the simple proof gives no promise. With the plain spread, the pull is always strong when much is still wrong. That was known before. New is our proof for the fast method itself, when it takes its steps in the plain spread: every round takes at least a fixed share of what is still wrong.',
    now: 'For simple models whose spread stays within bounds, we can say before learning starts how many rounds are enough, and that every start leads to the same answer. The proof does not cover large models like those that write or talk. In tests the method was about as good as the best known fast one, and better than a third one.',
    measured: [
      'The promise holds for models whose loss has a single valley, curved everywhere, neither too little nor too much (strongly convex and smooth), for a crowd with a Gaussian shape, for a spread that stays within bounds, and for small steps. Forecasts like the one here, a simple yes or no model that is kept from growing too sure, are of this kind.',
      'On the table at the start, every block is one of the 160 versions, as high as its chance of rain. After 220 rounds, 130 of them say rain. The reel is only an example: the thread for 4,817 rounds would be 22 times as long as the line.',
      'The wedding is an example. The 14 days are real: Seattle, 13 to 26 April 2014 (NOAA), with rain on nine of them. Each of the 160 versions is one number, its chance of rain. A real weather program has millions of numbers.',
      'Every height is worked out, not drawn: the blocks, the red block and the stair. The red block is what is still wrong. The method makes it small, for exactly these 14 days, and for the best answers it is 0. The learning is done when only 0.01 is left. The two brass wires are the smallest and the largest spread that the answers can have on the way, both drawn for the end of the second run.',
      'The stair is what is left at most if every round takes only the fixed share, which is 0.13 in 100. On the table it has one step for every 250 rounds, on a phone for every 500. Its last step is where the promise ends. The runs are much faster than that: a proof has to hold for the slowest round.',
      'Every run is the algorithm of the paper, round by round. The promise is Theorem 2 of the paper, with the constants for these 14 days and for this start, and the step size from its Appendix C.5. It is careful: from the start in the film it says at most 4,817 rounds, and the versions need 220.',
      'At the end, 160 other starts are tried at once. None of them needed more than 16 in 100 of its promised rounds. A start with a large spread must take smaller steps, so its promise is longer. All starts lead to the same best answers, for which 135 of the 160 versions say rain. A run stops when it is close enough, and there from 129 to 142 of them say so.',
    ],
    ask: 'How long must a weather program learn at most?',
    hook: 'It says 90% for rain tomorrow. But 160 versions of it do not agree.',
    keep: 'For simple models, we can promise how long learning takes at most.',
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
    about: 'A delivery driver has to park, find the parcel and walk to the door, at every stop of the day. How long this takes differs from street to street, and for most streets nobody has written it down. It matters for the climate too: cargo bikes park more easily, and could replace many vans. But where would it help most? We asked if a map can tell how long a stop takes.',
    fresh: 'We divided the cities into small six-sided areas, each about 300 metres wide. For every area we counted 674 kinds of things that a free map shows, such as parking places, blocks of flats and types of road. From these counts and the planned times of the stops, a computer learned to say how long stops take in areas that it had not seen. In five cities, it explained 55 in 100 of the differences between areas.',
    now: 'Before a van drives, a planner can see where stops will probably take long, also in areas without delivery records. The map is often right, but not always. So a day can be planned that fits, or a cargo bike can be tried there. If bikes are really faster was not answered: the comparison was still going on.',
    measured: [
      'The two large areas are examples, one of homes and one of busy city. Their streets are real, but we drew the houses, cars and parking places. The van with 100 parcels and its two stops, of 1:03 and 4:22 minutes, are examples too. The counts beside the busy area are counts of what you see there.',
      'A long stop takes more than 2½ minutes. Its share in each area of Boston, and the kind of each area, are read from Figure 1 of the paper, the share within about 3 in 100. The three areas that the van tries are read there too.',
      'On the table at the start, a block is as high as the share of long stops. For the map alone, each area has the mean of its kind: 41 in 100 in the busy city, 23 among quiet homes. These two means come from the planned times.',
      'At the end, the page counts the wide and small streets of the area where you put the van, on the real map. The study used many more signs than these two.',
      'The two kinds in Boston were found from the map alone, by grouping areas with similar counts. No times were used for this. This is a simpler step than the computer that learned from planned times. A typical stop is the middle one: half of the stops there are shorter and half are longer. All times are those that a delivery company planned for its stops, for parking, unloading and walking. Nobody measured them on the street. Driving between stops is not counted.',
      'In the film the blocks are blue or red as the map alone calls them. First each is as high as the mean of its kind, then as planned. The two agree in 538 of the 795 areas of Boston, about two of three. Agree means: red on the map and more than 30 in 100 long stops, or blue and not more. Of the areas with many long stops, 61 in 100 are red on the map, and of the others 73 in 100 are blue. If all areas were called blue, 58 in 100 would be right.',
      'The study used 9,184 routes of vans in five US cities, and no routes of bikes. The 55 in 100 belongs to the computer that learned, not to the two groups of Boston in the film. It says how much of the differences between areas is explained, and not how many areas are right. It was tested on 1,197 areas with 35,442 deliveries, always on areas that it had not learned from. Which blocks turn white in the film, as areas kept back from the computer, and how high its guesses are, is drawn. The streets come from OpenStreetMap and Overture Maps.',
    ],
    line: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    turn: '<button type="button" id="u-plan" class="turn pull">Expected from the map, or as planned. Up and down: the van goes on</button><a class="map" href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>',
    ask: 'Can a map tell where a delivery will take long?',
    hook: 'Boston in 795 blocks. The higher one is, the more stops there take long.',
    keep: 'A map can often show where stops take long, before anyone drives.',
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
    turn: '<input type="range" id="g-walk" class="turn pull" min="0" max="5" value="0" aria-label="Round the world with a watch. Keys 1 to 5 turn a clock, N changes a note">',
    about: 'Some things can only be known by comparing two at a time: the time in two cities, or how far a camera has turned between two photos. Each comparison is a note, and some notes may be wrong. One sees it on a round trip: back at the start, something does not fit. But there can be far more round trips than anybody can check. A phone that joins photos to one wide picture has this problem: every pair of photos says how far to turn, and all these turns must fit together.',
    fresh: 'We let every city set its clock as it likes, so that all notes fit as well as they can. What still does not fit is one number. An older number was already known to be 0 exactly when every round trip fits, but it can grow with the number of notes. In ours, what does not fit is divided by how many notes each city has. We proved that it is still 0 exactly when every round trip fits, for all cities linked by notes and for every angle. It is the smallest of a row of numbers, and we proved that this whole row lies between 0 and 2, for few cities or for many. So small and large networks can be compared.',
    now: 'We can know that all round trips fit without following a single one. If the number is above 0, at least one round trip does not fit, however the clocks are set.',
    measured: [
      'One red bead is 12 minutes by which a note does not fit its two clocks, and a blue bead counts the other way. When a clock is turned, one thread gets as much as the other loses. So along a round trip the red minus the blue stays exactly what the watch is wrong at home: two hours, ten beads.',
      'The time differences are those of 23 December. The note between Basel and Sydney still shows the difference in July, and so it is wrong today. The trip starts at the time it is in Basel now, and flying takes no time here.',
      'With two beads on each of the five threads, no note fits its two clocks: each misses by 24 minutes, or 12 degrees on the face of a clock. The number of our paper is then 1 minus the cosine of 12 degrees, which is 0.022. It is the number of this one round trip.',
      'The older number is the smallest eigenvalue of the gain Laplacian, named after the matrix it comes from. The same division was known before for plain networks and for quarter turns. The paper does it for every angle.',
      'In general the number is the smallest mismatch that is left over all notes together. Each city may set its clock freely, and some cities may weigh a little more in the sum than others.',
      'At the end there are eight cities and 17 notes, and only the note between Basel and Sydney is wrong. Each small watch is one of the 160 round trips, and the 41 red ones use this note. All were counted. A round trip visits no city twice, and its direction does not count. The threads of the three added cities are drawn thinner.',
      'Only the place of the hands on a face with twelve hours counts, so 12 hours more or less make no difference. And 0 means that the notes fit each other. If all notes of one city are changed alike, they still do.',
    ],
    line: 'Map: <a href="https://www.naturalearthdata.com/">Natural Earth</a>',
    ask: 'How do we know that all these time notes fit together?',
    hook: 'You set your watch by a note in every city. Back home, it is wrong.',
    keep: 'One number is zero only when every round trip fits.',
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
    turn: '<button type="button" id="l-out" class="turn pull">Send a guest out. Keys 1 to 7: one guest. P: another party</button>',
    about: 'Often we know things only by comparing two at a time: who came first, how far a robot has turned, which way a camera looked. Some of these comparisons contradict each other. How many of the things must we leave out until the others fit together? To find the fewest, one would have to try all choices, and with 60 guests there are already more than a billion billion.',
    fresh: 'We proved that one number, quick to compute, is never larger than this fewest. Such a limit was known for simpler comparisons: only the same or opposite, or only quarter turns. Ours holds for every angle, so also for the hands of a clock. One can see why: a guest who leaves lowers the number by 1 at most, and when all agree it is 0. We also proved many limits for the number itself, for example from how many lines each guest has.',
    now: 'If the number is 2.06, at least 3 guests must leave. This is certain without trying a single choice. Whoever finds three that are enough can stop looking for two. The same holds for robots or cameras whose measurements contradict each other.',
    measured: [
      'The lower side of the table stands exactly as many blocks high as the number says, for those who are left.',
      'The ring, the parties and the guests are made up. In the party of the film, 8 of the 21 statements are wrong by three hours, and all eight are about Mei, Luis or Carla. A thread is redder when more of its groups of three do not fit.',
      'The number is the disagreement per guest: the smallest mismatch that is left over all 21 statements together, shared out over the guests. Each guest may shift their own time, and some guests may count a little more than others. With all seven it is 2.06, without Mei 1.17, and without Mei and Luis 0.63. The more guests there are, the more choices: with 60 there are a billion billion. For three thousand guests who all speak about each other, a computer needed about three seconds.',
      'The paper proves the limit in one step for all guests who leave. The film shows it guest by guest. Why at most 1: take the best weights and shifts of the others, and give the guest who left the weight 0. Then only the threads to this guest are added, each by the weight at its other end, and all weights together are 1. When a guest leaves, the number can also stay or rise.',
      'We tested 160 made-up parties, and the film shows every fourth of them as a small table: beside it stands one blue block for each guest who had to leave. In each, one to four of seven guests are wrong, and a statement about any of them is wrong with a chance of 80 in 100. We tried all 128 choices for each. The number was never higher than the fewest, and rounded up it was exactly the fewest in 102 parties. In the other 58 it promised less than was needed.',
      'Hours are read on the face of a clock with twelve hours, so 12 hours more or less make no difference.',
    ],
    ask: 'At least how many of these guests are wrong?',
    hook: 'A ring is gone. Seven guests say who came when, and it does not fit.',
    keep: 'One quick number proves at least how many are wrong.',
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
    turn: '<button type="button" id="w-hang" class="turn pull">Hang up a topic. Keys 1 to 9: one topic</button>',
    about: 'Social networks often delete hateful posts, or block the people who write them. Another way is to answer them. But who would do that? On Twitter we collected people who posted hate and people who answered it. People who read the answers decided which ones speak against the hate. We asked if their words and their activity tell the two groups apart.',
    fresh: 'As far as we know, this was the first comparison of these two groups. For it we collected 1,290 answers to 558 hateful tweets, by 1,239 people who answered and 548 who posted. The two groups write differently. Those who post hate swear more, and write more about envy. Those who answer write more about government, law, leaders and religion.',
    now: 'From words and activity together, a program tells the two groups apart in 78 of 100 cases, when both groups are equally large. This could help a network to find people who may answer, and to support them. That was not tested yet. In the other 22 cases the program is wrong. It can give a hint about a group, and it must never be a verdict on a person.',
    measured: [
      'How often each group writes about the 11 topics is read from Figure 6 of our 2018 preprint on the same subject. They are the topics that its text names as clearly different and that the figure shows. The text also names two that the figure does not show: those who post hate write more about ugliness, and also with more good feelings.',
      'The figure has 16 more topics, which are left out here. Those who answer also write more about politics, anger and disgust, those who post hate about violence, death and cheerfulness.',
      'The 78 in 100 are the accuracy of the best of seven programs in the preprint. It was tested on people whom it had not seen, as many from one group as from the other, so guessing would be right in 50. It used all words, 200 topics, feelings, and the activity of an account, such as tweets and followers per day. Without the activity it was right in 79.',
      'The beam is a simple example. It is not the program that was right in 78 of 100 cases. Every topic weighs the same. It hangs at the logarithm of how many times as often one group writes about the topic. So the beam multiplies these numbers, as if every topic counted by itself. It stands level if a word is equally common in both groups.',
      'In the film seven topics hang on the beam, two of them on the red side. Together they are 2.3 times as typical of people who answer hate.',
      'The new person in the film is made up, and so are the topics this person writes about. A beam that leans to one side shows what is more common in a group. It cannot tell what one person thinks or does.',
      'In the two crowds behind the beam, each figure stands for one user in the collection. The 100 people stand for the share of right answers. The colour shows on which side a person really was, the place shows what the program said. Which of them are told wrongly is chosen by chance, as many on each side. The post and the answers are drawn, and their words are covered. No real post is shown.',
    ],
    ask: 'Who speaks up against hate, and can their writing tell?',
    hook: 'Someone posts hate. Someone else answers. Do these two write differently?',
    keep: 'Writing helps tell those who answer hate from those who post it.',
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

/** Where, the newest first. */
export const places = [
  { from: 2022, name: 'University of Basel', what: 'PhD in machine learning, in the Optimization of Machine Learning Systems group, with Aurelien Lucchi' },
  { from: 2017, to: 2022, name: 'IIT Kharagpur', what: 'BSc and MSc in Economics' },
];
