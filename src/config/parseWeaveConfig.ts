import { readFile, writeFile } from 'fs/promises';
import { join } from 'path';
import { WeaveConfig } from '../types.js';

const DEFAULTS: WeaveConfig = {
  version: 1,
  scan: ['.'],
  syncStrategy: 'pinned',
  ignoreBranchDivergence: false,
  allowDirty: false,
  searchable: true,
  hooks: {
    postMerge: true,
    postCheckout: true,
    prePush: true,
  },
  exclude: 'git-info',
};

// Writes weave.json with every default spelled out so developers can see which
// knobs exist. The 'wx' flag fails if the file exists, so it never overwrites.
// Returns true when a file was created.
export async function createDefaultConfig(cwd: string): Promise<boolean> {
  try {
    await writeFile(join(cwd, 'weave.json'), JSON.stringify(DEFAULTS, null, 2) + '\n', { flag: 'wx' });
    return true;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'EEXIST') return false;
    throw err;
  }
}

export async function parseWeaveConfig(cwd: string): Promise<WeaveConfig> {
  const configPath = join(cwd, 'weave.json');

  let raw: string;
  try {
    raw = await readFile(configPath, 'utf-8');
  } catch {
    // No weave.json present — return defaults
    return { ...DEFAULTS };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`Invalid JSON in weave.json`);
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error(`weave.json must be a JSON object`);
  }

  const obj = parsed as Record<string, unknown>;

  if (obj.scan !== undefined && (!Array.isArray(obj.scan) || obj.scan.some(s => typeof s !== 'string'))) {
    throw new Error(`weave.json: "scan" must be an array of strings`);
  }

  if (obj.syncStrategy !== undefined && obj.syncStrategy !== 'pinned' && obj.syncStrategy !== 'latest') {
    throw new Error(`weave.json: "syncStrategy" must be "pinned" or "latest"`);
  }

  if (obj.exclude !== undefined && obj.exclude !== 'git-info' && obj.exclude !== 'gitignore') {
    throw new Error(`weave.json: "exclude" must be "git-info" or "gitignore"`);
  }

  if (obj.ignoreBranchDivergence !== undefined && typeof obj.ignoreBranchDivergence !== 'boolean') {
    throw new Error(`weave.json: "ignoreBranchDivergence" must be a boolean`);
  }

  if (obj.allowDirty !== undefined && typeof obj.allowDirty !== 'boolean') {
    throw new Error(`weave.json: "allowDirty" must be a boolean`);
  }

  if (obj.searchable !== undefined && typeof obj.searchable !== 'boolean') {
    throw new Error(`weave.json: "searchable" must be a boolean`);
  }

  const hooks = typeof obj.hooks === 'object' && obj.hooks !== null
    ? obj.hooks as Record<string, unknown>
    : {};

  return {
    version: typeof obj.version === 'number' ? obj.version : DEFAULTS.version,
    scan: Array.isArray(obj.scan) ? obj.scan as string[] : DEFAULTS.scan,
    syncStrategy: (obj.syncStrategy as WeaveConfig['syncStrategy']) ?? DEFAULTS.syncStrategy,
    ignoreBranchDivergence: typeof obj.ignoreBranchDivergence === 'boolean' ? obj.ignoreBranchDivergence : DEFAULTS.ignoreBranchDivergence,
    allowDirty: typeof obj.allowDirty === 'boolean' ? obj.allowDirty : DEFAULTS.allowDirty,
    searchable: typeof obj.searchable === 'boolean' ? obj.searchable : DEFAULTS.searchable,
    hooks: {
      postMerge: typeof hooks.postMerge === 'boolean' ? hooks.postMerge : DEFAULTS.hooks.postMerge,
      postCheckout: typeof hooks.postCheckout === 'boolean' ? hooks.postCheckout : DEFAULTS.hooks.postCheckout,
      prePush: typeof hooks.prePush === 'boolean' ? hooks.prePush : DEFAULTS.hooks.prePush,
    },
    exclude: (obj.exclude as WeaveConfig['exclude']) ?? DEFAULTS.exclude,
  };
}
