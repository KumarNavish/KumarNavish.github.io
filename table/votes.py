"""Mechanics of the motion study. Times are absolute frame numbers at 24 Hz."""

from math import cos, exp, pi, radians, sin

FPS = 24
STEPS = (0, 84, 168, 216, 312)
HERO = 7
COLOURS = ("e0452b", "1646dc", "ffab19")
FIRST = ("012", "012", "012", "012", "0", "1", "2", "0", "1", "2")
LAST = ("12", "02", "01", "12", "02", "01", "12", "02", "01", "")
VOTE = "01"
ARM = 2.44
PIVOT = 3.905
HANG = 2.54
GRAVITY = 0.118  # set lengths per frame squared


def bounded(u):
    return min(1.0, max(0.0, u))


def ease(u):
    t = bounded(u)
    return t * t * t * (10 + t * (-15 + 6 * t))


def blend(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def stationary(f):
    for lo, hi in [(0, 7), (65, 87), (155, 171), (199, 221), (293, 311)]:
        if lo <= f <= hi:
            return lo
    return f


def stand(i):
    return ((i % 5 - 2) * 8.58, 19.5 if i < 5 else 0)


def pan(i, side, theta):
    x, y = stand(i)
    return x + side * ARM * cos(theta), y, PIVOT - HANG - side * ARM * sin(theta)


def side_of(row, c):
    return -1 if str(c) in row else 1


def response(t):
    # Exact step response of the pivot spring, with a small kick at contact.
    if t <= 0:
        return 0.0
    return 1 - exp(-0.147 * t) * (cos(0.365 * t) - 0.09 * sin(0.365 * t)) * (1 - ease((t - 17) / 7))


def target(row):
    # The beam is limited by a pair of spring stops.
    return radians((-1 if len(row) > 1 else 1) * (14.1 if len(row) in (0, 3) else 12.6))


def launch(c):
    return (222, 229, 236)[c]


def landing(i, c):
    return launch(c) + 29 + i % 5


def beam(i, f):
    if f < 119:
        if i != HERO:
            return 0.0
        impact = response(f - 30) - response(f - 35) - response(f - 41)
        return radians(9.35) * impact * (1 - ease((f - 100) / 18))
    old = target(FIRST[i])
    if f < 222:
        return old * response(f - 171 - i % 5)
    # Remove the load in colour order. The stops take the load again
    # when the next group lands.
    q = 0
    for c in range(3):
        q += side_of(FIRST[i], c) * (1 - response(f - launch(c)))
        q += side_of(LAST[i], c) * response(f - landing(i, c))

    def limited(q):
        return min(1.0, max(-1.0, q)) * 12.6 + min(2.0, max(0.0, abs(q) - 1)) * (
            0.75 if q > 0 else -0.75
        )

    return radians(limited(q))


def seat(i, row, c, theta):
    s = side_of(row, c)
    x, y, z = pan(i, s, theta)
    same = [k for k in range(3) if side_of(row, k) == s]
    sockets = {
        1: [(0, 0, 0.108)],
        2: [(-0.515, -0.07, 0.164), (0.515, 0.07, 0.164)],
        3: [(-0.554, -0.344, 0.195), (0.554, -0.344, 0.195), (0, 0.703, 0.21)],
    }
    a, b, h = sockets[len(same)][same.index(c)]
    return x + a, y + b, z + h


def rebound(t, v):
    # Successive free flights after an inelastic collision with the dish.
    if t <= 0:
        return 0.0
    for _ in range(3):
        v *= 0.273
        dt = 2 * v / GRAVITY
        if t <= dt:
            return t * (v - GRAVITY * t / 2)
        t -= dt
    return 0.0


def solo(f, c):
    start = ((-1.41, -2.47, 0.505), (-0.12, -3.04, 0.505), (1.27, -2.55, 0.505))[c]
    hit = (35, 41, 30)[c]
    t = f - hit
    dest = seat(HERO, VOTE, c, beam(HERO, f))
    x, y, z = dest
    if t >= 0:
        return x, y - 0.16 * exp(-0.14 * t) * cos(0.47 * t), z + rebound(t, 0.63)
    # Lift clear of the rim in front of the two forward chains. Release
    # with horizontal velocity through their gap, then let gravity act.
    h = seat(HERO, VOTE, c, beam(HERO, hit))[2]
    dt = 6.5
    peak = h + GRAVITY * dt**2 / 2
    gate = ((-2.94, -1.72, peak), (-1.88, -1.74, peak), (2.44, -1.71, peak))[c]
    if t < -dt:
        u = bounded((t + 23) / (23 - dt))
        p = blend(start, gate, ease(u))
        return p[0], p[1] - 0.35 * sin(pi * u) ** 2, p[2]
    u = 1 + t / dt
    return (*blend(gate[:2], (x, -0.16 + y), u**2.15), peak - 0.5 * GRAVITY * (t + dt) ** 2)


# Each colour travels to the adjacent station in its own order. A marble
# never changes colour, splits in two, or vanishes between the votes.
RING = (0, 1, 2, 3, 4, 9, 8, 7, 6, 5)


def next_stand(i, c):
    if c == 2:
        return (i + 5) % 10
    return RING[(RING.index(i) + (1 if c == 0 else -1)) % 10]


def marble(i, c, f):
    if f < 101:
        return solo(f, c) if i == HERO else None
    first = seat(i, FIRST[i], c, beam(i, f))
    if f < 168:
        hit = 132 + (i % 5) * 2 + (i // 5) * 3 + (2, 0, 5)[c]
        t = f - hit
        if t >= 0:
            return first[0], first[1], first[2] + rebound(t, 1.02)
        # The original trio rises as the camera travels. The others fall
        # from just above the frame, one wave along each row.
        if i == HERO and t < -10:
            p = seat(i, VOTE, c, beam(i, f))
            return blend(
                p, (first[0], first[1] - 1.25, first[2] + 5.9), ease((f - 101) / (hit - 111))
            )
        offset = max(-1.25, t * 0.125)
        if i < 4 and c == 2:
            offset = 0
        height = 5.9 - 0.059 * (t + 10) ** 2 if i == HERO else GRAVITY * t * t / 2
        return first[0], first[1] + offset, first[2] + height
    if f <= launch(c):
        return first
    j = next_stand(i, c)
    a = seat(i, FIRST[i], c, beam(i, launch(c)))
    b = seat(j, LAST[j], c, beam(j, landing(j, c)))
    t = f - landing(j, c)
    if t >= 0:
        x, y, z = seat(j, LAST[j], c, beam(j, f))
        return x, y, z + rebound(t, 1.04)
    dt = landing(j, c) - launch(c)
    u = 1 + t / dt
    x, y, z = blend(a, b, ease(u))
    # Ballistic arc with a separate apex for each colour. Travel is
    # slower at the ends so the marbles clear the rim on either side.
    bow = sin(pi * u)
    lane = (-1.0 if i < 5 else 1.0) if c == 2 else 0.0
    x += 1.34 * lane * bow**2
    y -= (1.65 if c == 0 else -0.51) * bow**2
    z += 4 * u * (1 - u) * (7.35 + 1.2 * c)
    # Lead the launch and arrival around the hangers. The back socket
    # slips out sideways while the front sockets use the front gap.
    for t0, p, idx, row, end in [
        (u * dt, a, i, FIRST[i], launch(c)),
        (-t, b, j, LAST[j], landing(j, c)),
    ]:
        if t0 >= 8:
            continue
        cx, cy, _ = pan(idx, side_of(row, c), beam(idx, end))
        k = ease(t0 / 1.9) * (1 - ease((t0 - 3) / 5))
        if p[1] - cy > 0.4:
            x += k * 1.18
            y += k * 0.1
        else:
            x += k * (cx - p[0])
            y += k * (cy - 1.22 - p[1])
    return x, y, z


def camera(f):
    u = ease((f - 87) / 46)
    return 15.38 * (86.4 / 15.38) ** u, 9.15 * u, 1.57 + 0.34 * u, 30 + 4 * u
