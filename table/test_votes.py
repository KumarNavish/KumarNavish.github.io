"""Check the actual landing positions and paths used by the motion test."""

import unittest
from itertools import combinations
from math import dist

import votes as v


class VoteTest(unittest.TestCase):
    def test_landing(self):
        for stop, layout, count in [(168, v.FIRST, 4), (216, v.FIRST, 4), (311, v.LAST, 9)]:
            totals = [0, 0, 0]
            rows = [""] * 10
            for c in range(3):
                used = set()
                for i in range(10):
                    x, y, z = v.marble(i, c, stop)
                    dest = min(range(10), key=lambda j: dist(v.stand(j), (x, y)))
                    self.assertNotIn(dest, used)
                    used.add(dest)
                    if stop == 311:
                        self.assertNotEqual(dest, i)
                    if x < v.stand(dest)[0]:
                        rows[dest] += str(c)
                        totals[c] += 1
                    self.assertGreater(z, 0.5)
            self.assertEqual(tuple(rows), layout)
            self.assertEqual(totals, [6, 6, 6])
            self.assertEqual(sum(len(r) > 1 for r in rows), count)
            for i, row in enumerate(rows):
                angle = v.beam(i, stop)
                if stop == 168:
                    self.assertEqual(angle, 0)
                else:
                    self.assertEqual(angle < 0, len(row) > 1)

    def test_clearance(self):
        for frame in range(v.STEPS[-1] * 4):
            points = []
            for i in range(10):
                for c in range(3):
                    p = v.marble(i, c, frame / 4)
                    if p is not None:
                        points.append(p)
            for a, b in combinations(points, 2):
                self.assertGreaterEqual(dist(a, b), 1.01, frame / 4)

    def test_holds(self):
        for frame in v.STEPS[1:-1]:
            self.assertEqual(v.stationary(frame - 2), v.stationary(frame + 2))
        for frame in (0, 84, 168, 216, 311):
            f = v.stationary(frame)
            self.assertEqual(v.camera(f), v.camera(frame))
            for i in range(10):
                self.assertAlmostEqual(v.beam(i, f), v.beam(i, frame))


if __name__ == "__main__":
    unittest.main()
