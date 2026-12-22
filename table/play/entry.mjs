import { play as vote } from './majority.mjs'
import { play as silk } from './silent-memory.mjs'
const scenes = new Map([
  ['majority', vote],
  ['silent-memory', silk],
])
export const games = [...scenes.keys()]
export function openGame(slug, stage, host) {
  const play = scenes.get(slug)
  if (!play) throw RangeError('Unknown experiment')
  return play(stage, host)
}
