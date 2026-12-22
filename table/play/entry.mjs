import { play as net } from './spectral-bounds.mjs'
import { play as turns } from './gain-graphs.mjs'
import { play as boats } from './signed-drift.mjs'
import { play as thaw } from './sparse-cache.mjs'
import { play as vote } from './majority.mjs'
import { play as silk } from './silent-memory.mjs'
const scenes = new Map([
  ['majority', vote],
  ['silent-memory', silk],
  ['sparse-cache', thaw],
  ['signed-drift', boats],
  ['gain-graphs', turns],
  ['spectral-bounds', net],
])
export const games = [...scenes.keys()]
export function openGame(slug, stage, host) {
  const play = scenes.get(slug)
  if (!play) throw RangeError('Unknown experiment')
  return play(stage, host)
}
