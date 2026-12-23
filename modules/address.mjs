/** Where an address leads. New ones are #<project>/<step> and the sections of the home page; older ones go to the nearest place. */
export const STEPS = 4;
const SECTIONS = ['current', 'published', 'built', 'background', 'contact'];
const OLD = [
  [/^(top|opening)$/, 'top'],
  [/majority/, 'majority'],
  [/memory/, 'memory'],
  [/cache|distillation/, 'distillation'],
  [/drift/, 'drift'],
  [/gradient|microregions|graphs|bounds|dynamics|^papers$/, 'published'],
  [/safepin|cl-plo|casepath|sciescape|spatial-world|einstein|^applied$/, 'built'],
  [/^(about|path)/, 'background'],
  [/^(research|timeline|now|past|frontier)$|^(work|read|project|chapter)\//, 'current'],
];
/** Returns {project, step} (step from 0), {section} to scroll to, or {} for the home page as it is. `open`: the projects that can be opened. */
export function place(hash, open) {
  const at = hash.replace(/^#/, '');
  if (!at) return {};
  const [, id, step] = at.match(/^([a-z]+)(?:\/(\d+))?$/) || [];
  if (open.includes(id)) return { project: id, step: Math.min(STEPS, Math.max(1, +step || 1)) - 1 };
  if (SECTIONS.includes(at)) return { section: at, native: true };
  const to = OLD.find(([pattern]) => pattern.test(at))?.[1];
  if (open.includes(to)) return { project: to, step: 0 };
  return to ? { section: to === 'top' || SECTIONS.includes(to) ? to : 'current' } : {};
}
