import { memory } from './memory-words.mjs';
import { drift } from './drift-words.mjs';
/** The words of the site. The build writes them into index.html, so that they can be read without JavaScript. */
export const site = 'https://kumarnavish.github.io/';
export const name = 'Navish Kumar';
export const role = 'PhD student in machine learning, University of Basel';
export const question = 'I study how chatbots and photo apps learn, why they forget, and when we can trust their answers.';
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
    hook: 'More practice made it forget its first birds even more.',
    keep: 'A photo known only by heart hardly teaches. Cut it differently.', ...memory },
  { id: 'drift', field: 'Continual learning', question: 'Why does a photo search lose your pizza after an update?',
    hook: 'It learned 20 new dishes. Now it looks for pizza in the wrong place.',
    keep: 'A few old photos, and all the others, show the new place.', ...drift },
  {
    id: 'majority',
    field: 'Majority voting',
    data: 'majority.json',
    key: 'm',
    question: 'When can you trust the vote of three chatbots?',
    hook: 'Three chatbots say how much medicine a child needs. What if two make the same mistake?',
    keep: 'Trust the vote only when each question has two right answers.',
    turn: '<button type="button" id="m-turn" class="turn">Correct the glasses. Left and right: the wish; up and down: the mistakes</button>',
    about: 'A chatbot can give a wrong answer and sound sure. So people ask several chatbots the same question and take the answer that most of them give. To make this safer, the usual advice is to use chatbots that make different mistakes. But how far can that help? I study when different mistakes are enough, and what is needed when they are not.',
    fresh: 'You say how many questions need an answer, and how many of the answers may be wrong. From test questions with known answers, the work then finds the smallest number of single answers that must be corrected. It counts over all the ways in which these answers could meet in a vote. Every question keeps its own mistakes; only which answers meet may change. If the number is above zero, different mistakes can never be enough.',
    now: 'From test questions with known answers, we can tell beforehand if different mistakes can make a group of chatbots safe enough. If they cannot, we know at least how many answers must be corrected.',
    says: 'For voters with fixed answer frequencies, the least number of changed votes that lets some dependence between them meet a target for answered questions and for errors is the value of a small linear program, and a real way to vote always attains it.',
    measured: [
      'The children, the doctor and the glasses are an example, not advice. The blue line on a glass marks the right amount.',
      'In the example, each of three chatbots is wrong for 10 of 20 children. That leaves 30 right answers. If 18 children get the right amount, at least two of three answers are right for each of them, which makes 36. So at least 6 answers must be corrected. Moving a mistake to another child changes places in one row only: the number of right answers stays 30. In the last board the glasses of each child are put in another order, the right answers in front.',
      'The real answers come from three open chatbots. We asked each of them 160 questions of general knowledge, 32 times each. They follow another rule than the children: a mistake cannot move to another question. How often a chatbot gives an answer to a question stays as it was, and only which answers meet in one vote may change. The limits are our choice: at least 90 in 100 questions are answered, and at most 5 in 100 of the given answers are wrong. For this at least 8.5 answers must be corrected in 160 questions, on average over all rounds. In the film each glass is the vote on one question, in one round, and a cross means that no two chatbots agree. In the best arrangement, 146 questions of this round are answered without corrections, and 15 of these answers are wrong. At most 7 may be wrong, because 5 in 100 of 146 is 7.3. After eight corrections 7 are wrong.',
      '“Enough” means in the best case: the mistakes would have to fall together in the best possible way.',
      'On 3,100 harder questions, about 3 answers in every 10 questions must be corrected, at the least, to answer 70 in 100, again with at most 5 in 100 of the answers wrong.',
      'In “Your turn” the smallest number is counted anew for every wish.',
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
    keep: 'One more number tells about how many words share the rest.',
    turn: '<button type="button" id="d-turn" class="turn">Second number on or off. Up and down: how many words share the rest</button>',
    about: 'A chatbot writes one word after another. For every next word it gives each of about 150,000 words a chance. The best chatbots are too large for a phone, so a small one learns to give the same chances as a large one. Storing all these chances costs too much. So people keep a short note: the four likeliest words, and one number for the rest. The small chatbot may later be used in a more careful way, so that it mostly says the likely words. I ask what the note still tells it then.',
    fresh: 'I can say exactly what a note leaves open. With one number for the rest, ten words or many thousands may share it, and the note looks the same. The limits I give are exact: no smaller range would hold for every chatbot, and nothing outside them fits the note. A second number, taken at another setting, tells among about how many words the rest is shared. At the two settings of the note nothing stays open then, and between them much less.',
    now: 'We can save a short note once and know, for every next word, how wrong the rest can be before we teach the small chatbot. With a second number, much less must be guessed. The small chatbot then copies the large one better by one of two usual measures, but it predicts real text slightly worse. And most of what the second number gives can be guessed from the four words, without storing it.',
    says: 'The chances of the four likeliest words and the total of the rest at one setting bound the total of the rest at any other setting between two sharp ends: a rest concentrated in words as large as the fourth, and one spread evenly over all words. The total of the rest at a second setting fixes the sum of squares, and so the effective number of words that share it. In three model families this shrinks the open range by about 80% against the number at the daring setting alone, and by 51 to 57% against the number at the careful setting alone, with no violation in 2.36 million checks. Most of this gain can be had by predicting the second number from the four words. The match with the large model gets better by one of two usual measures, and the prediction of real text slightly worse.',
    measured: [
      'The chances come from one open chatbot. What we call words are words and pieces of words: this chatbot has about 150,000 of them. The length of a strip is its chance, so “week 12” means 12 times in 100, when the chatbot is daring. In the film, “She called her mother every …” is one of the 160 sentences, and the four words and the 67 are real.',
      'The two large chatbots are examples. They are the two ends of what fits the note: the rest in pieces as large as the fourth word, or in 151,932 equal crumbs. The ten words on the red pieces are made up. The real chatbot lies between them: when it is careful, the rest comes 17 times in 100. On the phone, the blue zone shows what fits the note at careful: 0.01 to 61 in 100 with one number. The second number is the 17 itself, so nothing is left to guess at this setting.',
      'Chat programs call this setting “temperature”. Here daring is 2 and careful is 1. From 2 to 1 every chance is multiplied by itself, and then all are shrunk to 100 in 100 again. Two picks that are the same word give exactly these chances. A chatbot does not really pick twice.',
      'The picks in the film are an example. The 40 second picks fall on the same places in both rows. Of all pairs of picks that both fall in the rest, 1 in 10 are the same word if ten words share it equally, and 1 in 151,932 if all share it. So the second number tells about how many words share the rest: “10 words” then means that the rest behaves as if 10 equally likely words shared it.',
      'The 160 zones show the dial a little below careful, at 1.2, because at careful itself two numbers leave nothing to guess. There is one zone for each real sentence, from the smallest rest to the largest. It covers all that fits the note, on the same scale from 0 to 100 as on the phone. With one number a zone is 69 in 100 long on average, and with two 15. What the large chatbot really says, in red, lies inside every zone. Other chatbots would give other numbers. How well a small chatbot copies a large one was tested in the paper, not in this film.',
      'In “Your turn” the setting is half way, 1.5. All words of the rest are equally large, except when you pull against the second number. The second number is that of the strip you have set. The blue line shows exactly what fits the note.',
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
    turn: '<button type="button" id="n-turn" class="turn">Let the ball go. Up, down: start further back or nearer. S: the usual measure</button>',
    about: 'A weather program gives a chance of rain. To see how sure it is, one can ask a whole crowd of versions of it: where they agree, it is sure. The crowd learns from past days, round after round, until it fits them. A fast method for this has worked well in practice for years. But how many rounds does it need at most? The general promises for this method were slow, and the fast ones were for other methods or for special cases.',
    fresh: 'Learning is like a ball that goes down to the lowest place of a ground. The better the crowd fits the past days, the lower the ball lies. Usually one measures how far the answers spread by the square of the spread. Then higher does not mean steeper: a ball high up may creep, and the simple proof gives no promise. With the plain spread, the same ground is a bowl, and in a bowl higher always means steeper. That was known before. New is our proof for the fast method itself, when it takes its steps in the plain spread: every round takes at least a fixed share of the height that is left.',
    now: 'For simple models, we can say before learning starts how many rounds are enough, and that every start leads to the same answer. So we know when we may stop. The proof does not cover large models like those that write or talk. In the tests of the paper the method was about as good as the best known fast one, and better than a third one.',
    measured: [
      'The promise holds for models whose loss has a single valley, curved everywhere, neither too little nor too much (strongly convex and smooth), for a crowd with a Gaussian shape, for a spread that stays within bounds, and for small steps. Forecasts like the one here, a simple yes or no model that is kept from growing too sure, are of this kind.',
      'The wedding is an example. The 14 days are real: Seattle, 13 to 26 April 2014 (NOAA), with rain on nine of them. Each of the 160 versions is one number, its chance of rain, and they start before they have learned anything. A real weather program has millions of numbers, and the ground then has as many directions.',
      'The ground is worked out, not drawn: its height is what the method makes small, for exactly these 14 days. It is 0 at the lowest place, and a ball has arrived when 0.01 is left. You see spreads from 0.2 to 3. How far back a ball lies shows its spread, and with the usual measure the square of it, scaled so that both grounds are equally steep around the lowest place. The heights are the same on both. The ground is cut open beside the lowest place.',
      'For the first comparison, the ball takes plain steps: the steeper the ground, the longer the step, by the same rule on both grounds. After 36 of them, on the usual ground 88 in 100 of the height are left. In the bowl it has arrived almost fully, and each of these steps took at least 7 in 100 of the height. The blue lines show the height after every third step. The usual fast method takes cleverer steps and does not creep like this. There, the bulging ground breaks the simple proof.',
      'After that, every run is the algorithm of the paper, round by round. The promise is Theorem 2 of the paper, with the constants for these 14 days and for this start, and the step size from its Appendix C.5. It is careful: from the start in the film it says at most 4,817 rounds, and the ball needs 220.',
      'At the end, 160 other starts are tried at once. None of them needed more than 16 in 100 of its promised rounds. A start with a large spread must take smaller steps, so its promise is longer. All starts lead to the same lowest place, where 135 of the 160 versions say rain. A run stops when it is close enough, and there from 129 to 142 of them say so.',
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
    now: 'Before a van drives, a planner can see where stops will probably take long, also in areas without delivery records. The map is often right, but not always. So a day can be planned that fits, or a cargo bike can be tried there. If bikes are really faster was not answered in this paper: the comparison was still going on.',
    measured: [
      'The two large areas are examples, one of homes and one of busy city. Their streets are real, but we drew the houses, cars and parking places. The van with 100 parcels and its two stops, of 1:03 and 4:22 minutes, are examples too. The counts beside the areas are counts of what you see there.',
      'A long stop takes more than 2½ minutes. Its share in each area of Boston, and the kind of each area, are read from Figure 1 of the paper, the share within about 3 in 100. Areas near 30 in 100 are nearly white.',
      'At the end, the page counts the wide and small streets of the area you press on the real map. The study used many more signs than these two.',
      'The two kinds in Boston were found from the map alone, by grouping areas with similar counts. No times were used for this. It is a separate, simpler step than the computer that learned from planned times. A typical stop is the middle one: half of the stops there are shorter and half are longer. All times are those that a delivery company planned for its stops, for parking, unloading and walking. Nobody measured them on the street. Driving between stops is not counted.',
      'In the film Boston is colored first by the map alone and then by the planned times. The two agree in 538 of the 795 areas of Boston, about two of three. Agree means: red on the map and more than 30 in 100 long stops, or blue and not more. Of the areas with many long stops, 61 in 100 are red on the map, and of the others 73 in 100 are blue. If all areas were called blue, 58 in 100 would be right.',
      'The study used 9,184 routes of vans in five US cities, and no routes of bikes. The 55 in 100 belongs to the computer that learned, not to the two groups of Boston in the film. It says how much of the differences between areas is explained, and not how many areas are right. It was tested on 1,197 areas with 35,442 deliveries, always on areas that it had not learned from. The streets come from OpenStreetMap and Overture Maps.',
    ],
    line: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    turn: '<a class="map" href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>',
    ask: 'Can a map tell where a delivery will take long?',
    hook: 'Two stops of the same van. One takes one minute, the other over four.',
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
    turn: '<button type="button" id="g-turn" class="turn">Another line. Up and down change its note</button>',
    about: 'Some things can only be known by comparing two at a time: the time in two cities, or how far a camera has turned between two photos. Each comparison is a note, and some notes may be wrong. One sees it on a round trip: back at the start, something does not fit. But there can be far more round trips than anybody can check. A phone that joins photos to one wide picture has this problem: every pair of photos says how far to turn, and all these turns must fit together.',
    fresh: 'We let every city set its clock as it likes, so that all notes fit as well as they can. What still does not fit is one number. An older number was already known to be 0 exactly when every round trip fits, but it can grow with the number of notes. In ours, what does not fit is divided by how many notes each city has. We proved that it is still 0 exactly when every round trip fits, for all cities linked by notes and for every angle. It is the smallest of a row of numbers, and we proved that this whole row lies between 0 and 2, for few cities or for many. So small and large networks can be compared.',
    now: 'We can know that all round trips fit without following a single one. If the number is above 0, at least one round trip does not fit, however the clocks are set.',
    measured: [
      'The time differences are those of 23 December. Two notes still show the difference in July, and so they are wrong today. The trip starts at the time it is in Basel now, and flying takes no time here.',
      'The red on a line is how much its note does not fit the two clocks at its ends. When a clock is turned, one line gets as much as the other loses. So along a round trip the red, added up in one direction, stays exactly what the watch is wrong at home. If the clocks are turned too far, there is more red, in both directions.',
      'What cannot be settled: every city turns its clock as well as it can; what does not fit then is added up, and divided by the notes that each city has.',
      'With 20 minutes on each of the three lines, every note is wrong by 10 degrees on the face of a clock. The number is then 1 minus the cosine of 10 degrees, which is 0.015.',
      'The older number is the smallest eigenvalue of the gain Laplacian, named after the matrix it comes from. The same division was known before for plain networks and for quarter turns. The paper does it for every angle.',
      'In general the number is the smallest mismatch that is left over all notes together. Each city may set its clock freely, and some cities may weigh a little more in the sum than others. It is worked out anew for every picture.',
      'New York is six hours behind Basel, and São Paulo two hours ahead of New York. So São Paulo is four hours behind Basel, but the note says five. Before this note is corrected, 80 of the 160 round trips are wrong; after it, 41. A round trip visits no city twice, and its direction does not count.',
      'Only the place of the hands on a face with twelve hours counts, so 12 hours more or less make no difference. And 0 means that the notes fit each other. If all notes of one city are changed alike, they still do.',
      'The three photos are an example: one photo, cut into three pieces that overlap. Here a note is an angle instead of hours. A real phone must also find how photos are shifted.',
    ],
    line: 'Map: <a href="https://www.naturalearthdata.com/">Natural Earth</a>. Photo: <a href="https://www.inaturalist.org/observations/212072210">Great Egret</a> by cesar stastny, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, cropped and cut into three',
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
    turn: '<button type="button" id="l-turn" class="turn">Send this guest out, or bring the guest back. Up and down: another guest. P: another party</button>',
    about: 'Often we know things only by comparing two at a time: who came first, how far a robot has turned, which way a camera looked. Some of these comparisons contradict each other. How many of the things must we leave out until the others fit together? To find the fewest, one would have to try all choices, and with 60 guests there are already more than a billion billion.',
    fresh: 'We proved that one number, quick to compute, is never larger than this fewest. Such a limit was known for simpler comparisons: only the same or opposite, or only quarter turns. Ours holds for every angle, so also for the hands of a clock. One can see why: a guest who leaves lowers the number by 1 at most, and when all agree it is 0. We also proved many limits for the number itself, for example from how many lines each guest has.',
    now: 'If the number is 2.06, at least 3 guests must leave. This is certain without trying a single choice. Whoever finds three that are enough can stop looking for two. The same holds for robots or cameras whose measurements contradict each other.',
    measured: [
      'The ring, the parties and the guests are made up. In the film, 8 of the 21 statements are wrong by three hours, and all eight are about Mei, Luis or Carla. A line is redder when more of its groups of three do not fit.',
      'The number is the disagreement per guest: the smallest mismatch that is left over all 21 statements together, shared out over the guests. Each guest may shift their own time, and some guests may count a little more than others. It is computed for every picture, and the table stands exactly that high. The stair has steps of exactly 1. For three thousand guests who all speak about each other, a computer needed about three seconds.',
      'The paper proves the limit in one step for all guests who leave. The film shows it guest by guest. Why at most 1, as the red bars show: take the best weights and shifts of the others, and give the guest who left the weight 0. Then only the lines to this guest are added, each by the weight at its other end, and all weights together are 1. When a guest leaves, the number can also stay or rise.',
      'We tested 160 made-up parties, and the film shows every fourth of them. In each, one to four of seven guests are wrong, and a statement about any of them is wrong with a chance of 80 in 100. We tried all 128 choices for each. The number was never higher than the fewest, and rounded up it was exactly the fewest in 102 parties. In the other 58 it promised less than was needed.',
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
    turn: '<button type="button" id="w-turn" class="turn">Hang this topic up, or take it down. Up and down: another topic</button>',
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
      'In the crowds, each figure stands for one user in the collection. The 100 people stand for the share of right answers. The colour shows on which side a person really was, the place shows what the program said. Which of them are told wrongly is chosen by chance, as many on each side. No real post is shown.',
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
