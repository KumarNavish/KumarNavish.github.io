// Every word of the page. `npm run build` writes them into index.html. On a phone the sentences in <i class="m"> wait behind “more”.
const part = ([value, name, colour]) => `<span class="part ${colour}"><b>${value}</b><i>${name}</i></span>`, eq = (parts, signs) => `<div class="eq">${parts.map((p) => typeof p === 'string' ? `<span class="op">${p}</span>` : part(p)).join('')}</div>${signs ? `<p class="signs">${signs}</p>` : ''}`;
export const live = (r, c) => `<div class="live" data-r="${r}" data-c="${c}"></div>`;
/** The four questions, each with its address, why it is asked, the answer in one line, and what the work is about, as the first page says it. The question stands on the first page and opens the page of its own. */
export const questions = [
  ['words', 'How much of a large model must a small one see?', 'A language model gives every word it knows a chance to come next, 152,064 numbers each time. A small model learns by copying them from a large one. How many of them does it need?', 'Five numbers do almost as well.', 'Small language models learn by copying large ones.'],
  ['vote', 'When can a panel of language models be trusted?', 'One model can be wrong, so several are asked, and an answer goes out only when enough of them agree. When is that safe, and how much help does the panel need when it is not?', 'The least help can be counted beforehand.', 'Several models vote. Sometimes most of them are wrong together.'],
  ['photos', 'When does practice stop teaching?', 'A network that learns something new forgets what it knew, so a few old examples are practised again and again. After a while that no longer helps, although the examples are still the same. What has changed?', 'It has learned them by heart.', 'A network practises old photos so that it does not forget them.'],
  ['trust', 'How far can old examples be trusted?', 'While a network learns something new, everything it knew before shifts. A few stored examples must tell where the rest went. How much of what they say can be believed?', 'Less, the more often they were practised.', 'Learning shifts old knowledge. A few kept photos must show how.'],
];
/** The first work, told while the page is scrolled: [from, to (in pictures of the film)], class, text. */
export const film = [
  ['-.12 .42', 'foot', '<h2>Which word would you choose?</h2><p>Here is the sentence again, one book for each word, and the last book is empty. Type your word on it, or just scroll on. The book will open and show how likely a large language model finds that word here.</p>'],
  ['.95 1.95', 'side', '<h2 id="yours">cat: 32 in 100.</h2><p id="odds">That is how likely a language model finds this word here. No other word is given more.</p>'],
  ['2.3 3.05', 'tag', '<p>The model is called Qwen2.5-7B. It knows 152,064 words, and at every gap it gives a chance to each of them. Printed out, the chances for this one gap fill a book.</p>'],
  ['4.75 5.6', 'tag', '<p>At the next word the chances are different, so it needs a book of its own.</p>'],
  ['6.35 7.15', 'side', '<h2>One novel takes 100,000 books.</h2><p>A small model can learn from a large one by reading these books: at every word it sees all that the large one thought possible. But a single novel already takes a library.</p>'],
  ['8.35 8.95', 'side', '<h2>How much of each book does it need?</h2><p>To find out, I cut one up. Every word becomes a square of paper whose area is its chance: a large one for cat, hardly a crumb for most of the others. <i class="m">Now the question can be laid on a table.</i></p>'],
  ['9.4 10.3', 'side', '<h2>Four words are kept, the rest is measured.</h2><p>The usual way keeps the four likeliest words. The other 152,060 are laid side by side in one row, and only its length is written down. The row is too long for a table, so it runs over a sheet in sixteen lines, like text. <i class="m">Each line is as high as the squirrel, the fourth word, because none of the others is taller.</i></p>'],
  ['10.6 11.35', 'side', '<h2>The length cannot tell these two apart.</h2><p><i class="m">A small model learns from softened chances, where a word weighs as much as its square is wide. For that the length is all it needs.</i> When a model writes, the chance itself counts, and that is the paper. These two rows are equally long, yet one covers the whole sheet and the other almost nothing.</p>'],
  ['12.3 13.35', 'side sheet', '<h2>Real rows fill about one line.</h2><p><i class="m">Real rows are less free.</i> Pushed together, the paper of this row fills about one line of the sixteen. It can never fill more than the sheet, which is proved, and it stops near one line in gap after gap, which is measured. <i class="m">The unlikely words share their row in much the same way, and for this reason the length does give the paper.</i></p>' + eq([['182', 'length', 'y'], '×', ['1', 'height', 'y'], '÷', ['16', 'lines', ''], '=', ['11.4', 'paper', 'p']], 'in squirrels: length × height is the sheet, ÷ 16 is one line')],
  ['13.9 14.7', 'side sheet', '<h2>Five numbers are then enough.</h2><p>Four chances and one length are five numbers, and from them the share that was thrown away can be calculated. For this gap the equation says that all the other words together hold 38 percent of the chance. Counted in the full book, it is 37.</p>' + eq([['11.4', 'the others', 'p'], '÷ (', ['11.4', 'the others', 'p'], '+', ['18.4', 'the four', 'y'], ') =', ['.38', 'the book says .37', 'y']], 'share of the others = others ÷ (others + four)')],
  ['15.1 16.05', 'side sheet', '<h2>It holds in 12,000 new gaps.</h2><p><i class="m">One gap proves little, so the equation was tried on 12,000 more. That one line in sixteen is filled had been fixed before, on other texts.</i> Every dot is a gap, to the right what the equation says, upwards what the full book says. <i class="m">If the words filled all sixteen lines, no dot could lie above the diagonal.</i> With one line filled they gather around the diagonal, as the slider shows.</p>' + live(0, 4)],
  ['17.7 18.3', 'side', '<h2>A slip can replace each book.</h2><p>Five numbers fit on a slip of paper, and they stand for all 152,064.</p>'],
  ['19.2 20.42', 'side', '<h2>The whole novel in one book.</h2><p>All the slips together make one book, 2 megabytes instead of 30 gigabytes. A small model taught from it guesses the next word as well as one taught from the library, with an error of 2.07 for both, once both are tuned. <i class="m">With the length alone a small model learns worse, and the equation wins back 86 percent of that loss, other guesses 60 to 63.</i> On plain prose the library still teaches a little better.</p>'],
];
/** The other three: the six steps of each as [heading, text]. */
export const works = [
  [
    ['Four models answer one question.', 'Is 221 a prime number? Three of the four models say no. Three are enough here, so the panel answers, and it is right, since 221 is 13 times 17. Touch a vote to see what a single change of mind does.'],
    ['Five votes are needed from four models.', 'Now the panel gets 200 questions. Each model is right on half of them, and 140 should be answered with at most 7 mistakes, one in twenty. <i class="m">There are enough right votes for that.</i> But on average every question also carries two wrong votes, and three right ones beside two wrong ones would take five voters.'],
    ['Every wrong vote needs a place.', '<i class="m">The wrong votes have to lie somewhere.</i> Of its four votes a question answered rightly can hold one wrong one, a question left open two, and a question answered wrongly all four. That makes 281 places. The models cast 400 wrong votes, and however these are spread, 119 of them find no place and are left over below.'],
    ['The places can be counted beforehand.', 'A vote without a place has to be corrected, by a person or by a better model. <i class="m">How many there are at least follows from how often each model is right and from what was promised, so it can be counted before the panel starts.</i> Try it for a panel of your own.'],
    ['In 3,520 checks the count was never too high.', '<i class="m">A lower limit is worth nothing if it is ever too high, so I looked for a case where it is.</i> Each dot is one panel, to the right what an estimate says, upwards what was really needed. <i class="m">Estimates that assume how the models fail together come closer, but hundreds of times they ask for too much. The count of places needs no such assumption.</i>'],
    ['A panel can be refused before it starts.', 'With fewer than 119 corrections this panel cannot answer 140 questions and keep its promise, and nobody has to try it to find that out. <i class="m">With more it may still fail, because the count knows how often each model is right, but not which of them fail together.</i> Move the budget to see both cases.'],
  ],
  [
    ['A few old photos are kept for practice.', 'Here are 120 photos of 20 kinds of birds, all that was kept of what a network learned before. While it learns new things it sees them over and over, so that it does not forget the birds. One would think that more practice keeps more.'],
    ['It learns the photos by heart.', 'Each photo lies where the network stands: the farther right, the surer it is of the name. <i class="m">What a photo teaches grows with the doubt that is left, and after 50 rounds the stored ones leave hardly any. Of 120 others of the same kinds the network names 81 by then, and 79 after 400 rounds.</i> It goes on learning the photos and no longer learns the birds.'],
    ['A changed look brings the doubt back.', 'If the network sees only a cut of the photo, without the head, it doubts again. So let it practise the whole photo with two answers at once, the right name and what it says itself about the cut. <i class="m">The name pulls to the right, the cut pulls back, and the photo rests where the two balance.</i> Move the frame over the head, and hardly any doubt is left.'],
    ['The resting place can be calculated.', 'From what the network says about the cut, the equation gives how sure it will remain of the whole photo. <i class="m">For most photos that is well below certainty, so they keep something to teach, and a heavier cut leaves more.</i> The photos wait at the lower edge, because nothing has been measured yet.'],
    ['All 120 photos come to rest on the diagonal.', 'Then the network practised for 1,000 more rounds and was asked about every whole photo. No answer misses the equation by more than a thousandth. <i class="m">At weight 4 the equation still holds, but the cut now pulls so hard that the network forgets most of the names.</i> This is a small run, made for this page.'],
    ['It helps where practice went too far.', 'So a photo gets its changed look only when it is known by heart and the cut still shows the bird. Each dot is one of 22 tests with pictures, sounds and sentences, and 19 of them gained<i class="m">, on average more where more had been learned by heart</i>. <i class="m">With equal computing, over ten collections, 65.6 of 100 answers were right instead of 63.8.</i> Move the line to compare both sides.'],
  ],
  [
    ['Learning something new moves the old.', 'The blue dots are pictures of one kind, placed where the network sees them. When it learns something new, the whole cloud moves along the black arrow. <i class="m">In real use nobody can see that, because the old pictures are gone.</i> Five stored ones are left, in yellow, and they can only say how far they moved themselves.'],
    ['Practice carries the five away from the rest.', 'The five are practised again and again, the others never, and with every practice the five run a little farther ahead. The usual rule trusts them as much as they agree with each other. <i class="m">Since they run together, it trusts them more and more, while they speak less and less for the rest.</i>'],
    ['The best guess has the smallest square.', 'If the yellow arrow goes too far, follow it only part of the way. That part is the trust. What is still missing to the cloud is the error, and its square, drawn in red, is smallest where the corner is a right angle. Drag the point there. <i class="m">After 833 practices it lies before the middle, and going all the way is worse than not moving at all.</i>'],
    ['Practice lowers the best trust.', '<i class="m">A right angle can be calculated.</i> Let the tip of the black arrow drop straight onto the yellow one. How far along it lands is its shadow, and divided by the length of the yellow one it is the best trust. Practice leaves the shadow nearly as it was and stretches the arrow. <i class="m">This is the reason why the trust has to fall, just where the usual rule lets it rise.</i>'],
    ['Closer than the usual rule in all 23 tests.', '<i class="m">For the test the two arrows were measured on a few extra pictures, and the best trust on pictures nobody had used.</i> The shadow comes closer to the best trust than the usual rule every time, missing by .11 on average instead of .54. The four dots far below come from one larger network, where the shadow still trusts too much.'],
    ['Counting the practices is almost enough.', 'In real use <i class="m">there are no extra pictures, but</i> one thing is always known: how often each stored one was practised. So take the usual trust and lower it with every practice, by a rule of thumb to half after 50. <i class="m">Over 18 tests 61.22 of 100 answers are then right, and 61.25 with a method that may look at all the old data. Networks trained widely before gain little.</i>'],
  ],
];
export const steps = ['Known', 'Found', 'Why', 'Predicted', 'Tested', 'Now'];
export const article = `<section id="approach">
  <h2>I look for the reason behind what models do.</h2>
  <p class="lead">A good reason says more than I have seen so far. It tells me what should happen in a case nobody has tried, and so it can turn out wrong. When it holds, there is something to build on.</p>
  <p class="lead">The four works above have one thing in common. Each begins with something small that people let stand for something large: a few numbers for a whole model, a vote for the truth, a few stored photos for all that was learned before. I look for the place where this goes wrong, write the reason as an equation, and measure what the equation says next. So each of them is told in the same six steps, from what was known to what can be done now.</p>
</section>

<section id="papers">
  <h2>Published papers</h2>
  <p class="lead">The same interest runs through the earlier papers: one eigenvalue tells whether a whole graph is balanced, a street map tells how long a delivery will take.</p>
  <ul>
    <li><h3><a href="https://arxiv.org/abs/2507.07853">Optimization Guarantees for Square-Root Natural-Gradient Variational Inference</a></h3>
      <div><p class="by"><b>Navish Kumar</b>, Thomas Möllenhoff, Mohammad Emtiyaz Khan, Aurelien Lucchi</p>
      <p class="in">Transactions on Machine Learning Research (TMLR), 2025</p>
      <p class="found">Natural-gradient methods converge fast in practice, and it was hard to prove why. Written with the square root of the covariance, a proof goes through: for a Gaussian the method converges exponentially fast when the loss is strongly convex and smooth, the iterates stay bounded and the steps are small.</p>
      <p class="to"><a href="https://openreview.net/pdf/3da75e8a611992da2d33233fc5bfa44e66728d85.pdf">PDF on OpenReview</a><a href="https://arxiv.org/abs/2507.07853">arXiv</a></p></div></li>
    <li><h3><a href="https://arxiv.org/abs/2301.12887">Modelling the performance of delivery vehicles across urban micro-regions to accelerate the transition to cargo-bike logistics</a></h3>
      <div><p class="by">Max Schrader, <b>Navish Kumar</b>, Nicolas Collignon, Esben Sørig, Soonmyeong Yoon, Akash Srivastava, Kai Xu, Maria Astefanoaei</p>
      <p class="in">NeurIPS 2022 workshop; arXiv preprint 2023</p>
      <p class="found">What OpenStreetMap shows of a small area already says how long a delivery stop is planned to take there. Learned from 674 kinds of map tags in 1,197 areas, the prediction reaches a mean R² of 0.55 on areas it had not seen.</p>
      <p class="to"><a href="https://arxiv.org/abs/2301.12887">arXiv</a></p></div></li>
    <li><h3><a href="https://arxiv.org/abs/2009.13788">Normalized Laplacians for gain graphs</a></h3>
      <div><p class="by">M. Rajesh Kannan, <b>Navish Kumar</b>, Shivaramakrishna Pragada</p>
      <p class="in">American Journal of Combinatorics, 2022</p>
      <p class="found">All eigenvalues of these matrices lie between 0 and 2, and the smallest one speaks for the whole graph: if the graph is connected, it is 0 exactly when the graph is balanced.</p>
      <p class="to"><a href="https://arxiv.org/abs/2009.13788">arXiv</a></p></div></li>
    <li><h3><a href="https://doi.org/10.1016/j.laa.2021.05.009">Bounds for the extremal eigenvalues of gain Laplacian matrices</a></h3>
      <div><p class="by">M. Rajesh Kannan, <b>Navish Kumar</b>, Shivaramakrishna Pragada</p>
      <p class="in">Linear Algebra and its Applications, 2021</p>
      <p class="found">How far a graph is from balance is its frustration number, the fewest vertices whose removal leaves it balanced. The smallest eigenvalue is never larger than that.</p>
      <p class="to"><a href="https://arxiv.org/abs/2102.07560">arXiv</a><a href="https://doi.org/10.1016/j.laa.2021.05.009">DOI</a></p></div></li>
    <li><h3><a href="https://doi.org/10.1145/3371158.3371172">Interaction dynamics between hate and counter users on Twitter</a></h3>
      <div><p class="by">Binny Mathew, <b>Navish Kumar</b>, Pawan Goyal, Animesh Mukherjee</p>
      <p class="in">Proceedings of the 7th ACM IKDD CoDS and 25th COMAD, pages 116–124, 2020</p>
      <p class="found">From words, activity and personality, a classifier tells accounts that post hate from accounts that counter it, with an accuracy of 78% on a balanced test set.</p>
      <p class="to"><a href="https://doi.org/10.1145/3371158.3371172">DOI</a><a href="https://arxiv.org/abs/1812.02712">Preprint of 2018, arXiv</a></p></div></li>
  </ul>
</section>

<section id="background">
  <h2>Background</h2>
  <dl>
    <div><dt>Since 2022</dt><dd><h3>University of Basel</h3><p>PhD in machine learning, in the Optimization of Machine Learning Systems group, with Aurelien Lucchi</p></dd></div>
    <div><dt>2017 to 2022</dt><dd><h3>IIT Kharagpur</h3><p>BSc and MSc in Economics</p></dd></div>
  </dl>
</section>

<section id="contact">
  <h2>Contact</h2>
  <p class="lead">Programs collect addresses from pages like this one, so mine is folded away. Touch every photo that does not show the bird’s head, and it opens.</p>
  <form id="lock">
    <noscript><p>The photos need JavaScript.</p></noscript>
    <div class="cuts" role="group" aria-label="Sixteen photos of birds"></div>
    <p class="fold"><button class="go">Unfold the address</button><span role="status"></span></p>
    <div class="slip" inert><div><p class="mail"><a></a></p><p><button type="button">Copy</button></p></div></div>
  </form>
  <p class="to"><a href="https://scholar.google.com/citations?user=BFCHfngAAAAJ">Google Scholar</a><a href="https://github.com/KumarNavish">GitHub</a><a href="https://dmi.unibas.ch/de/personen/navish-kumar/">University profile</a></p>
</section>
<p class="small">The four current works are not published yet. The opening shows only whole words in small letters, without the rude ones. <a href="photos.html">Who took the bird photos</a></p>`;
