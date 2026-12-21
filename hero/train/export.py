"""Export probability planes. Run with one BLAS thread for consistency."""
import os
os.environ['OPENBLAS_NUM_THREADS'] = '1'
os.environ['OMP_NUM_THREADS'] = '1'
from pathlib import Path
import numpy as np
import json
import zlib
from train import run

ROOT = Path(__file__).resolve().parent
SIZE = 160, 140
COUNT = np.prod(SIZE).item() // 5
DISTANCES = [0., .002, .004, .007, .01, .013, .018, .03, .06, .12, .25]
WATCH = [0,1,3,6,10,15,25,40,65,100,150,225,320,440,600,800,1000,1200,1500]
LEARN = [0,3,6,10,15,25,40,65,150,440,1500]
PRACTISE = [10,25,40,65,100,150,225,320,440,600,1000]


def targets():
    return [np.fromfile(ROOT / (s+'.gray'), 'u1').reshape(SIZE)/255 for s in ['first','second']]


def record(v, checkpoint=None):
    frames = []
    def watch(phase, step, ask):
        if phase == 0 and step == 3000:
            frames.append(ask(0))
        if phase == 1 and step in WATCH:
            frames.append(ask(int(v < 0)))
    r = run(*targets(), stored=0 if v < 0 else COUNT, view=max(v,0),
            watch=watch if v <= 0 else None, checkpoint=checkpoint)
    print(v, r['error_on_first'], r['error_on_stored'], flush=True)
    return dict(r, frames=frames)


def plane(a):
    return np.rint(a*255).astype('u1').tobytes()


def build(read):
    bare, exact = read(-1.), read(0.)
    assert np.array_equal(bare['frames'][0],exact['frames'][0])
    frames = [bare['frames'][0]]
    def snapshots(r, steps):
        frames.extend(r['frames'][1+WATCH.index(s)] for s in steps)
    snapshots(bare, LEARN)
    frames.append(bare['answer'])
    snapshots(exact, PRACTISE)
    errors = []
    for v in DISTANCES:
        r = read(v)
        assert np.array_equal(r['kept'], exact['kept'])
        assert np.array_equal(r['label'], exact['label'])
        frames.append(r['answer'])
        errors.append([float(r['error_on_stored']), float(r['error_on_first'])])
    meta = dict(width=SIZE[1], height=SIZE[0], count=COUNT, spacing=106,
                learn=LEARN, practise=PRACTISE, distances=DISTANCES, errors=errors,
                unassisted=float(bare['error_on_first']))
    samples = np.column_stack([exact['kept'],exact['label']]).astype('u1')
    answers = samples.tobytes()+b''.join(map(plane,frames[1:]))
    return {'exposure.bin': plane(frames[0]), 'answers.bin': answers, 'answers.pack': zlib.compress(answers, 9),
            'exposures.mjs': ('export default '+json.dumps(meta,indent=2)+'\n').encode()}


if __name__ == '__main__':
    import argparse
    from concurrent.futures import ProcessPoolExecutor
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    from functools import partial
    state = {}
    results = {-1.: record(-1., state)}
    with ProcessPoolExecutor(max_workers=3) as pool:
        variants = pool.map(partial(record, checkpoint=state), DISTANCES)
        results.update(zip(DISTANCES, variants))
    for name, data in build(results.__getitem__).items():
        path = ROOT.parent / name
        if args.check:
            assert path.read_bytes() == data, name
        else:
            path.write_bytes(data)
