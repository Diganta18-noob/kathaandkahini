import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { films, filmsIn, findFilm, latest, neighbours } from '../app/catalogue.ts';

test('every film has a unique id, a title and a cover file', () => {
  assert.equal(new Set(films.map(film => film.id)).size, films.length);
  for (const film of films) {
    assert.ok(film.title, film.id);
    assert.ok(existsSync(`public${film.cover}`), film.cover);
  }
});

test('hosted films keep the ids saved analytics use', () => {
  assert.deepEqual(films.filter(film => film.source.kind === 'site').map(film => film.id),
    ['abhimanyu', 'part-2', 'part-3', 'part-4', 'part-5', 'part-6', 'part-7', 'chhath']);
});

test('both epics hold the episodes published by 23 December 2026', () => {
  const numbers = series => filmsIn(series).map(film => film.number);
  for (const n of [1, 7, 8, 9, 12, 14, 16, 37]) assert.ok(numbers('mahabharata').includes(n), `Mahabharata ${n}`);
  for (const n of [6, 7, 8, 10, 31]) assert.ok(numbers('ramayana').includes(n), `Ramayana ${n}`);
  assert.deepEqual(numbers('mahabharata'), numbers('mahabharata').toSorted((a, b) => a - b));
});

test('latest is the highest number in the series', () => {
  for (const series of ['mahabharata', 'ramayana']) {
    assert.equal(latest(series).number, Math.max(...filmsIn(series).map(film => film.number)));
  }
});

test('neighbours skip gaps and stop at the ends of a series', () => {
  assert.equal(neighbours(findFilm('ramayana-8')).next.id, 'ramayana-10');
  assert.equal(neighbours(findFilm('mahabharata-8')).previous.id, 'part-7');
  assert.equal(neighbours(findFilm('abhimanyu')).previous, undefined);
  assert.equal(neighbours(latest('mahabharata')).next, undefined);
});

test('an unknown id finds nothing', () => {
  assert.equal(findFilm('nope'), undefined);
  assert.equal(findFilm(null), undefined);
});

test('films carry only what the page shows', () => {
  for (const film of films) assert.ok(!('text' in film), film.id);
});
