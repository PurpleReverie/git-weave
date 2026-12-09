import { readFile, writeFile, rm } from 'fs/promises';

// A "managed block" is a marker-delimited section weave owns inside a file it
// shares with the user (exclude files, .ignore). Everything outside the
// markers is left untouched.
export interface BlockMarkers {
  start: string;
  end: string;
}

export const DEFAULT_MARKERS: BlockMarkers = {
  start: '# weave managed — do not edit this block manually',
  end: '# end weave',
};

async function readOrEmpty(path: string): Promise<string> {
  try {
    return await readFile(path, 'utf-8');
  } catch {
    return '';
  }
}

// Splits content into the lines inside the block and the lines outside it,
// using inBlock as a simple state machine gate.
function partition(content: string, markers: BlockMarkers): { inside: string[]; outside: string[] } {
  const inside: string[] = [];
  const outside: string[] = [];
  let inBlock = false;

  for (const line of content.split('\n')) {
    if (line === markers.start) { inBlock = true; continue; }
    if (line === markers.end) { inBlock = false; continue; }
    (inBlock ? inside : outside).push(line);
  }

  return { inside, outside };
}

export async function readManagedBlock(path: string, markers = DEFAULT_MARKERS): Promise<string[]> {
  const { inside } = partition(await readOrEmpty(path), markers);
  return inside.filter(line => line.trim() !== '');
}

function replaceBlock(content: string, entries: string[], markers: BlockMarkers): string {
  // trimEnd ensures no trailing blank lines between existing content and the managed block.
  const stripped = partition(content, markers).outside.join('\n').trimEnd();
  const block = entries.length === 0 ? '' : [markers.start, ...entries, markers.end].join('\n') + '\n';
  // Conditional join avoids a leading newline when the file is new/empty.
  return stripped ? `${stripped}\n${block}` : block;
}

// Rewrites the block in `path` to hold exactly `entries` (none removes it).
// Skips the write when nothing changed, so files weave has no business in
// are never created. With removeIfEmpty, a file left empty is deleted.
export async function writeManagedBlock(
  path: string,
  entries: string[],
  { markers = DEFAULT_MARKERS, removeIfEmpty = false }: { markers?: BlockMarkers; removeIfEmpty?: boolean } = {}
): Promise<void> {
  const existing = await readOrEmpty(path);
  const updated = replaceBlock(existing, entries, markers);
  if (updated === existing) return;

  if (updated.trim() === '' && removeIfEmpty) {
    await rm(path, { force: true });
  } else {
    await writeFile(path, updated, 'utf-8');
  }
}
