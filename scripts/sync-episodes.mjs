// Reads the project's publishing records and writes the website's episode list and covers.
// It never writes outside this site. Usage: npm run episodes:sync [-- --check-links]
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = join(dirname(fileURLToPath(import.meta.url)), '..');
const uploads = join(site, '..', '..', 'FINAL-UPLOADS');
const hosted = ['abhimanyu', 'part-2', 'part-3', 'part-4', 'part-5', 'part-6', 'part-7', 'chhath'];

export function parseTitle(firstLine) {
  return firstLine
    .replace(/\s*#Shorts\s*$/i, '')
    .replace(/\s*\|\s*(Mahabharata|Ramayana)(\s+(Episode|Ep|Part))?\s+\d+\s*$/i, '')
    .trim();
}

export function parseCaption(raw) {
  const paragraphs = raw.replace(/^\uFEFF/, '').replace(/\r/g, '').split('\n')
    .map(line => (/^(TITLE|DESCRIPTION)$/.test(line.trim()) ? '' : line)).join('\n')
    .split(/\n\s*\n/).map(part => part.trim()).filter(Boolean);
  const title = parseTitle(paragraphs[0]?.split('\n')[0] ?? '');
  if (!title) return null;
  const text = (paragraphs[1] ?? '').replace(/\s+/g, ' ').split(/(?<=[.?!])\s+/)
    .filter(sentence => !/Katha & Kahini|told in Hindi|Hindi (retelling|(illustrated )?Short)|^#/i.test(sentence)).join(' ');
  return { title, text };
}

export function parseCsv(raw) {
  const rows = [[]];
  for (const [, quoted, plain, end] of raw.replace(/^\uFEFF/, '').matchAll(/(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r?\n|$)/g)) {
    rows.at(-1).push(quoted === undefined ? plain : quoted.replaceAll('""', '"'));
    if (end !== ',') rows.push([]);
  }
  const [head, ...body] = rows.filter(row => row.some(Boolean));
  return body.map(row => Object.fromEntries(head.map((name, i) => [name, row[i] ?? ''])));
}

export function selectPublished(rows) {
  return rows.flatMap(row => {
    const name = /^(Mahabharata|Ramayana)-Episode-(\d+)$/.exec(row.Episode);
    const video = /[?&]v=([\w-]{11})/.exec(row.YouTube);
    if (!name || !video || /\bYouTube\b/.test(row.Pending)) return [];
    const series = name[1].toLowerCase();
    const number = Number(name[2]);
    return [{ package: row.Episode, id: `${series}-${number}`, series, number, videoId: video[1] }];
  });
}

function readPackage(name) {
  const folder = [join(uploads, name), join(uploads, 'Completed', name)].find(existsSync);
  if (!folder) throw new Error(`${name}: package folder not found`);
  const read = file => existsSync(join(folder, 'captions', file)) ? readFileSync(join(folder, 'captions', file), 'utf8') : '';
  const caption = parseCaption(read('YouTube-Shorts.txt') || `${read('youtube-title.txt')}\n\n${read('youtube-description.txt')}`);
  if (!caption) throw new Error(`${name}: title not found`);
  const images = readdirSync(join(folder, 'thumbnails')).filter(file => /\.(jpe?g|png)$/i.test(file));
  const cover = images.find(file => file === 'youtube.jpg') ?? images[0];
  if (!cover) throw new Error(`${name}: cover not found`);
  return { ...caption, coverFile: join(folder, 'thumbnails', cover) };
}

async function unavailable(videoId) {
  const url = `https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${videoId}`;
  const response = await fetch(url);
  return response.ok ? null : response.status;
}

/** Fills a new folder first and swaps it in only when that worked, so a failure keeps the old files. */
export async function replaceFolder(target, fill) {
  const next = `${target}.new`;
  rmSync(next, { recursive: true, force: true });
  mkdirSync(next, { recursive: true });
  try {
    await fill(next);
  } catch (error) {
    rmSync(next, { recursive: true, force: true });
    throw error;
  }
  rmSync(target, { recursive: true, force: true });
  renameSync(next, target);
}

async function main() {
  const { default: sharp } = await import('sharp');
  const published = selectPublished(parseCsv(readFileSync(join(uploads, 'Publication-status.csv'), 'utf8')))
    .map(episode => ({ ...episode, ...readPackage(episode.package) }))
    .sort((a, b) => a.series.localeCompare(b.series) || a.number - b.number);

  if (process.argv.includes('--check-links')) {
    for (const episode of published) {
      const status = await unavailable(episode.videoId);
      if (status) console.log(`UNAVAILABLE ${episode.id} (${status})`);
    }
  }

  await replaceFolder(join(site, 'public', 'covers'), async folder => {
    const save = (from, id) => sharp(from).resize({ width: 540 }).webp({ quality: 78 }).toFile(join(folder, `${id}.webp`));
    for (const id of hosted) await save(join(site, 'public', 'assets', `${id}.jpg`), id);
    for (const episode of published) await save(episode.coverFile, episode.id);
  });

  const entries = published.map(({ id, series, number, videoId, title }) => ({ id, series, number, videoId, title }));
  writeFileSync(join(site, 'app', 'catalogue.generated.ts'),
    `// Written by scripts/sync-episodes.mjs. Do not edit.\nexport const published = ${JSON.stringify(entries, null, 2)} as const;\n`);
  console.log(`${entries.length} published episodes, ${hosted.length} hosted films`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
