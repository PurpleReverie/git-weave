import { join, sep } from 'path';
import { WeaveConfig } from '../types.js';
import { writeManagedBlock } from './managedBlock.js';

// Separate markers so this block never mixes with the child-dir block that
// readExcludeEntries / weave clean treat as a list of child directories.
const SEARCH_EXCLUDE_MARKERS = {
  start: '# weave managed (search) — do not edit this block manually',
  end: '# end weave (search)',
};

// Hiding children from git also hides them from ripgrep, which honours
// .git/info/exclude and .gitignore — and ripgrep backs VS Code's file search
// and most coding agents' search tools. A root `.ignore` file is read by
// ripgrep but not git, and its `!` rules win, so children stay searchable
// while `git status` stays clean. Each child's own .gitignore still applies.
export async function updateSearchIgnore(
  gitRoot: string,
  childDirs: string[],
  config: WeaveConfig
): Promise<void> {
  const entries = config.searchable
    ? childDirs.map(dir => `!/${dir.split(sep).join('/')}/`)
    : [];
  await writeManagedBlock(join(gitRoot, '.ignore'), entries, { removeIfEmpty: true });

  // With git-info the exclude list is local-only, so keep .ignore local too.
  // With gitignore the child list is committed, so .ignore is committable too.
  if (config.exclude !== 'git-info') return;
  await writeManagedBlock(
    join(gitRoot, '.git', 'info', 'exclude'),
    entries.length > 0 ? ['/.ignore'] : [],
    { markers: SEARCH_EXCLUDE_MARKERS }
  );
}
