// Arranges a wall beside the page, so that nothing on it stops.
import { buildTree } from './tree.mjs';
onmessage = ({ data: [job, z, aspects, aspect, down, k] }) =>
  postMessage([job, buildTree({ V: z.length, z, aspect: (i) => aspects[i] }, aspect, down, k)]);
