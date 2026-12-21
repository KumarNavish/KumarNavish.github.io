"""A small network learns one picture, then a second, and is asked for the first again.

The network answers one question: at this point of picture 0 or 1, is there light? Its input is a position
and which picture is meant; its output is a probability, trained by cross-entropy on hard yes/no labels.
While it learns the second picture it may practise a few stored points of the first, either exactly where they
were stored (view=0) or a little beside them, keeping the stored label (view>0, in picture widths).
Every frame that the page shows is this network's output. Needs numpy only.
"""
import numpy as np


def contrast(tone, middle=.36, steepness=8):
    """Nearly two-tone, with 3.5% accidents: a stored label can be wrong about its surroundings."""
    return .035 + .93 / (1 + np.exp(-(tone - middle) * steepness))


def run(first, second, stored=1500, view=0., seed=0, frequency=7., features=96, width=96,
        steps=(2500, 1500), batch=512, practice=768, rate=3e-3, watch=None, checkpoint=None):
    """first, second: tone arrays in [0, 1] of the same shape. watch(phase, step, ask) is called before every
    step and once at the end of each phase; ask(picture) returns the network's answer at every point."""
    rng = np.random.default_rng(seed)
    first, second = contrast(first), contrast(second)
    height, wide = first.shape
    directions = rng.normal(size=(2, features)) * frequency
    row, column = np.mgrid[0:height, 0:wide]
    points = np.stack([column.ravel() / height, row.ravel() / height], 1).astype('f4')

    def encode(p, picture):
        z = p @ directions * 2 * np.pi
        which = np.tile([1. - picture, float(picture)], (len(p), 1))
        return np.concatenate([np.sin(z), np.cos(z), which], 1).astype('f4')

    sizes = [2 * features + 2, width, width, width, 1]
    weights = [(rng.normal(size=pair) * np.sqrt(2 / pair[0])).astype('f4') for pair in zip(sizes, sizes[1:])]
    biases = [np.zeros(n, 'f4') for n in sizes[1:]]
    parameters = weights + biases
    mean = [np.zeros_like(p) for p in parameters]
    square = [np.zeros_like(p) for p in parameters]
    clock = 0

    def forward(x):
        layers = [x]
        for i in range(4):
            z = layers[-1] @ weights[i] + biases[i]
            layers.append(np.maximum(z, 0) if i < 3 else z)
        return layers

    def probability(z):
        return 1 / (1 + np.exp(-np.clip(z, -30, 30)))

    def step(x, label, share, speed):
        nonlocal clock
        layers = forward(x)
        # All an example sends back is prediction minus label. At loss 0 it is 0.
        back = ((probability(layers[-1][:, 0]) - label) * share)[:, None].astype('f4')
        dw, db = [0] * 4, [0] * 4
        for i in range(3, -1, -1):
            dw[i], db[i] = layers[i].T @ back, back.sum(0)
            if i:
                back = (back @ weights[i].T) * (layers[i] > 0)
        clock += 1
        for k, (p, g) in enumerate(zip(parameters, dw + db)):
            mean[k] = .9 * mean[k] + .1 * g
            square[k] = .999 * square[k] + .001 * g * g
            p -= speed * (mean[k] / (1 - .9 ** clock)) / (np.sqrt(square[k] / (1 - .999 ** clock)) + 1e-8)

    inputs = [encode(points, picture) for picture in (0, 1)]
    def ask(picture):
        return probability(forward(inputs[picture])[-1][:, 0]).reshape(height, wide)

    a, b = first.ravel(), second.ravel()
    even = np.full(batch, 1 / batch)
    # A sweep can fork the same state immediately after the first picture.
    # Include the optimiser and generator so each branch equals a full rerun.
    state = parameters + mean + square
    if checkpoint:
        clock, rng.bit_generator.state = checkpoint['step'], checkpoint['rng']
        for p, saved in zip(state, checkpoint['arrays']):
            p[:] = saved
    else:
        for s in range(steps[0]):
            if watch: watch(0, s, ask)
            i = rng.integers(len(a), size=batch)
            step(inputs[0][i], (rng.random(batch) < a[i]).astype('f4'), even, rate)
        if checkpoint is not None:
            checkpoint.update(step=clock, rng=rng.bit_generator.state, arrays=[p.copy() for p in parameters + mean + square])
    if watch: watch(0, steps[0], ask)
    # The ink follows 106 turns per image height. Draw actual grid points,
    # sampled without replacement close enough to the centreline to touch it.
    dx, dy = column-(wide-1)/2, row-(height-1)/2
    turn = np.hypot(dx,dy)*106/height - np.arctan2(dy,dx)/(2*np.pi)
    candidates = np.flatnonzero(abs(turn-np.rint(turn)) < .19)
    kept = rng.choice(candidates, stored, replace=False)
    label = (rng.random(stored) < a[kept]).astype('f4')
    settle = steps[1] * .6
    total = [np.zeros_like(p, dtype=np.float64) for p in parameters]
    start = steps[1] * 2 // 3
    for s in range(steps[1]):
        if watch: watch(1, s, ask)
        speed = rate if s < settle else rate * (.5 * (1 + np.cos(np.pi * (s - settle) / (steps[1] - settle))) + .02)
        i = rng.integers(len(b), size=batch)
        x, y, share = inputs[1][i], (rng.random(batch) < b[i]).astype('f4'), even
        if stored:
            j = rng.integers(stored, size=practice)
            near = points[kept[j]] + rng.normal(size=(practice, 2)).astype('f4') * (view * wide / height)
            x = np.concatenate([x, encode(near, 0)])
            y = np.concatenate([y, label[j]])
            share = np.concatenate([share, np.full(practice, 1 / practice)])
        step(x, y, share, speed)
        if s >= start:
            for accum, p in zip(total, parameters):
                accum += p
    for p, accum in zip(parameters, total):
        p[:] = accum / (steps[1] - start)
    if watch: watch(1, steps[1], ask)
    answer = ask(0)
    floor = -(a * np.log(a) + (1 - a) * np.log(1 - a)).mean()
    q = answer.ravel()
    on_picture = -(a * np.log(q + 1e-9) + (1 - a) * np.log(1 - q + 1e-9)).mean() - floor
    q = q[kept]
    on_stored = -(label * np.log(q + 1e-9) + (1 - label) * np.log(1 - q + 1e-9)).mean() if stored else None
    return dict(answer=answer, second=ask(1), kept=np.stack([kept % wide, kept // wide], 1), label=label,
                error_on_first=float(on_picture), error_on_stored=None if on_stored is None else float(on_stored))
