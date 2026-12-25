/** Where an address leads. New ones are #<project>/<step> and the sections of the home page; older ones go to the nearest place. */
export const STEPS = 4;
const SECTIONS = ['current', 'published', 'background', 'contact'];
const OLD = [
  [/^(top|opening)$/, 'top'],
  [/majority/, 'majority'],
  [/memory/, 'memory'],
  [/cache|distillation/, 'distillation'],
  [/drift/, 'drift'],
  [/gradient|microregions|graphs|bounds|dynamics|^papers$/, 'published'],
  [/^(about|path|built|applied|safe|cl-)|^work\/|casepath|sciescape|spatial-world|einstein/, 'background'],
  [/^(research|timeline|now|past|frontier)$|^(read|project|chapter)\//, 'current'],
];
/** Returns {project, step} (step from 0: the parts of the film; -1: the model before it), {section} to scroll to, or {} for the home page as it is. `open`: what has a page;
 * films: those of them that are films, whose player knows how many chapters there are. */
export function place(hash, open, films = []) {
  const at = hash.replace(/^#/, '');
  if (!at) return {};
  const [, id, step] = at.match(/^([a-z-]+)(?:\/(\d+))?$/) || [];
  if (open.includes(id)) return { project: id, step: Math.min(films.includes(id) ? 9 : STEPS, step ? Math.max(1, +step) : 0) - 1 };
  if (SECTIONS.includes(at)) return { section: at, native: true };
  const to = OLD.find(([pattern]) => pattern.test(at))?.[1];
  if (open.includes(to)) return { project: to, step: -1 };
  return to ? { section: to === 'top' || SECTIONS.includes(to) ? to : 'current' } : {};
}
