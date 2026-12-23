import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
export const root = new URL('../', import.meta.url);
export const read = (path) => readFileSync(new URL(path, root), 'utf8');
export const unpacked = (path) => new Uint8Array(gunzipSync(readFileSync(new URL('tests/data/' + path, root)))).buffer;
