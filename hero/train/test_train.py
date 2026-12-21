"""Run with python3 -B -m unittest discover -s hero/train."""
import unittest
import numpy as np
from train import run


class Checkpoint(unittest.TestCase):
    def test_resume_matches_uninterrupted_training(self):
        a = np.linspace(0, 1, 30 * 24).reshape(30, 24)
        settings = dict(width=12, features=9, steps=(20, 15), batch=32, practice=16)
        checkpoint = {}
        run(a, a[::-1], stored=0, checkpoint=checkpoint, **settings)
        for view in [0., .028]:
            config = dict(settings, stored=40, view=view)
            expected = run(a, a[::-1], **config)
            actual = run(a, a[::-1], checkpoint=checkpoint, **config)
            for key in expected:
                np.testing.assert_array_equal(actual[key], expected[key], err_msg=key)
