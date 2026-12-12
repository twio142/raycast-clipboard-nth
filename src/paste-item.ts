import type { LaunchProps } from '@raycast/api';
import { Clipboard, environment, showHUD } from '@raycast/api';
import { executeSQL } from '@raycast/utils';

interface Row { kind: 'text' | 'image' | 'file', text: string | null, image_path: string | null }

// Raycast's Clipboard.read only reaches offsets 0-5.
const RAYCAST_MAX = 6;

const isTinycast = () => Boolean((process.versions as Record<string, string | undefined>).tinycast);

function parentDir(p: string): string {
  const trimmed = p.replace(/\/+$/, '');
  return trimmed.slice(0, trimmed.lastIndexOf('/'));
}

// supportPath is <AppSupport>/<tinycast-bundle-id>/extension-support/<extension>,
// and the clipboard database sits at the root of that bundle folder.
function tinycastClipboardDb(): string {
  return `${parentDir(parentDir(environment.supportPath))}/clipboard.sqlite3`;
}

// Same orders as Tinycast's history list: the Pinned section (oldest pin first, ties
// newest first), then everything else newest first. Re-copying an item reinserts it,
// so rowid order is recency; pinned rows never move.
const QUERIES = {
  pinned: 'SELECT kind, text, image_path FROM items WHERE pinned_at IS NOT NULL ORDER BY pinned_at, rowid DESC',
  recent: 'SELECT kind, text, image_path FROM items WHERE pinned_at IS NULL ORDER BY rowid DESC',
};

async function pasteTinycastRow(kind: 'recent' | 'pinned', n: number, label: string) {
  const rows = await executeSQL<Row>(tinycastClipboardDb(), `${QUERIES[kind]} LIMIT 1 OFFSET ${n - 1}`);
  const item = rows[0];
  if (!item)
    return showHUD(`There is no ${label}`);

  switch (item.kind) {
    case 'text':
      if (item.text !== null)
        return Clipboard.paste(item.text);
      break;
    case 'image':
      if (item.image_path)
        return Clipboard.paste({ file: item.image_path });
      break;
    case 'file':
      if (item.text)
        return Clipboard.paste({ file: item.text });
      break;
  }
  return showHUD(`The ${label} has no content to paste`);
}

async function pasteRaycastRecent(n: number, label: string) {
  if (n > RAYCAST_MAX)
    return showHUD(`Raycast only exposes the ${RAYCAST_MAX} most recent items`);
  const content = await Clipboard.read({ offset: n - 1 });
  if (content.text === undefined && content.file === undefined && content.html === undefined) {
    return showHUD(`There is no ${label}`);
  }
  return Clipboard.paste(content);
}

export default async function Command(props: LaunchProps<{ arguments: Arguments.PasteItem }>) {
  const raw = props.arguments.index.trim();
  const n = Number(raw);
  if (!/^\d+$/.test(raw) || n < 1) {
    await showHUD(`"${raw}" is not a positive whole number`);
    return;
  }
  const kind = props.arguments.kind === 'pinned'
    ? 'pinned'
    : 'recent';
  const label = kind === 'pinned'
    ? `pinned item #${n}`
    : `clipboard item #${n}`;

  if (isTinycast()) {
    await pasteTinycastRow(kind, n, label);
  } else if (kind === 'recent') {
    await pasteRaycastRecent(n, label);
  } else {
    await showHUD('Pinned items are only supported in Tinycast');
  }
}
