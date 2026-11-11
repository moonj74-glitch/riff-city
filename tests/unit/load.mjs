// Loads the pure Riff City modules into a fresh namespace for Node tests.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(here, '..', '..', 'src', 'js');
const PURE = ['00-core.js', '01-theory.js', '02-model.js', '03-requirements.js', '03a-case.js', '03b-arcade.js', '03c-case2.js', '04-storage.js', '07-sources.js'];

export function loadRC(extra = {}) {
  const sandbox = { console, TextEncoder, TextDecoder, btoa, atob, setTimeout, clearTimeout };
  Object.defineProperties(sandbox, Object.getOwnPropertyDescriptors(extra));
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  for (const f of PURE) vm.runInContext(fs.readFileSync(path.join(SRC, f), 'utf8'), sandbox, { filename: f });
  return sandbox.RC;
}

// Values created inside the sandbox have their own Array/Object prototypes, so compare as JSON.
export const plain = (v) => JSON.parse(JSON.stringify(v));
