import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseCaption, parseTitle, parseCsv, selectPublished } from '../scripts/sync-episodes.mjs';

test('title loses its series suffix and hashtag', () => {
  assert.equal(parseTitle("Sahadeva's Broken Bow | Mahabharata Episode 25"), "Sahadeva's Broken Bow");
  assert.equal(parseTitle('Who Rushed to Rescue Duryodhana? | Mahabharata Episode 30 #Shorts'), 'Who Rushed to Rescue Duryodhana?');
  assert.equal(parseTitle('How Did Satyaki Win Without His Chariot? | Mahabharata 13 #Shorts'), 'How Did Satyaki Win Without His Chariot?');
  assert.equal(parseTitle('Why Did Rama and Sugriva Circle a Fire? | Ramayana Ep 6 #Shorts'), 'Why Did Rama and Sugriva Circle a Fire?');
  assert.equal(parseTitle('How Arjuna Stopped Ashwatthama’s Agneyastra | Mahabharata Part 8'), 'How Arjuna Stopped Ashwatthama’s Agneyastra');
});

test('Hindi and punctuated titles come back unchanged', () => {
  assert.equal(parseTitle('चक्रव्यूह में अकेला अभिमन्यु?'), 'चक्रव्यूह में अकेला अभिमन्यु?');
  assert.equal(parseTitle("Shiva's Bow Was a Whole Year: How Tripura Fell | Mahabharata Episode 38 #Shorts"), "Shiva's Bow Was a Whole Year: How Tripura Fell");
});

test('caption with TITLE and DESCRIPTION labels is understood', () => {
  assert.deepEqual(parseCaption('TITLE\r\nA Fall | Mahabharata Ep 12 #Shorts\r\n\r\nDESCRIPTION\r\nBhima jumps clear.\r\n\r\nTAGS\r\nx'),
    { title: 'A Fall', text: 'Bhima jumps clear.' });
});

test('caption text drops the channel boilerplate sentence', () => {
  assert.equal(parseCaption('T | Ramayana Episode 7\n\nSita drops jewels. Ramayana Episode 7 is an illustrated Hindi retelling by Katha & Kahini.').text, 'Sita drops jewels.');
});

test('caption text drops the Hindi illustrated Short sentence', () => {
  assert.equal(parseCaption('T\n\nVali asks why. A Hindi illustrated Short from the Valmiki Ramayana.').text, 'Vali asks why.');
});

test('an empty caption is reported as missing', () => {
  assert.equal(parseCaption('TITLE\n'), null);
});

test('CSV cells may hold commas and quotes', () => {
  assert.deepEqual(parseCsv('"A","B"\r\n"x, y","say ""hi"""\r\n'), [{ A: 'x, y', B: 'say "hi"' }]);
});

test('only published episodes are selected', () => {
  const row = (Episode, YouTube, Pending = '') => ({ Episode, YouTube, Pending });
  assert.deepEqual(selectPublished([
    row('Mahabharata-Episode-08', 'https://www.youtube.com/watch?v=jFMXOjL1Y2k'),
    row('Mahabharata-Episode-10', '', 'YouTube review'),
    row('Mahabharata-Episode-38', 'https://www.youtube.com/watch?v=aaaaaaaaaaa', 'YouTube scheduled'),
    row('Diwali-Special', 'https://www.youtube.com/watch?v=bbbbbbbbbbb'),
  ]), [{ package: 'Mahabharata-Episode-08', id: 'mahabharata-8', series: 'mahabharata', number: 8, videoId: 'jFMXOjL1Y2k' }]);
});

test('a pending Instagram job does not hide an episode that is live on YouTube', () => {
  const row = Pending => ({ Episode: 'Mahabharata-Episode-37', YouTube: 'https://www.youtube.com/watch?v=aaaaaaaaaaa', Pending });
  assert.equal(selectPublished([row('Instagram review')]).length, 1);
  assert.equal(selectPublished([row('Instagram review | YouTube uploading')]).length, 0);
});

test('a failed cover leaves the old covers in place', async () => {
  const { replaceFolder } = await import('../scripts/sync-episodes.mjs');
  const root = mkdtempSync(join(tmpdir(), 'covers-'));
  const target = join(root, 'covers');
  mkdirSync(target);
  writeFileSync(join(target, 'old.webp'), 'old');
  await assert.rejects(replaceFolder(target, async folder => {
    writeFileSync(join(folder, 'new.webp'), 'new');
    throw new Error('unreadable image');
  }));
  assert.deepEqual(readdirSync(root), ['covers']);
  assert.deepEqual(readdirSync(target), ['old.webp']);
  await replaceFolder(target, async folder => writeFileSync(join(folder, 'new.webp'), 'new'));
  assert.deepEqual(readdirSync(root), ['covers']);
  assert.deepEqual(readdirSync(target), ['new.webp']);
  rmSync(root, { recursive: true });
});
