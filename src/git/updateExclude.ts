import { mkdir } from 'fs/promises';
import { join, relative } from 'path';
import { ResolvedThread, WeaveConfig } from '../types.js';
import { targetDirForThread } from '../sync/targetDir.js';
import { readManagedBlock, writeManagedBlock } from './managedBlock.js';
import { updateSearchIgnore } from './updateSearchIgnore.js';

function excludePath(gitRoot: string, config: WeaveConfig): string {
  return config.exclude === 'git-info'
    ? join(gitRoot, '.git', 'info', 'exclude')
    : join(gitRoot, '.gitignore');
}

export async function readExcludeEntries(gitRoot: string, config: WeaveConfig): Promise<string[]> {
  return readManagedBlock(excludePath(gitRoot, config));
}

export async function updateExclude(
  gitRoot: string,
  threads: ResolvedThread[],
  config: WeaveConfig
): Promise<void> {
  if (config.exclude === 'git-info') {
    await mkdir(join(gitRoot, '.git', 'info'), { recursive: true });
  }

  const entries = threads.map(t => relative(gitRoot, targetDirForThread(t.filePath)));
  await writeManagedBlock(excludePath(gitRoot, config), entries);
  await updateSearchIgnore(gitRoot, entries, config);
}
