import {test, expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {mockSignedIn} from './fixtures.mjs';
test.beforeEach(async ({page}) => mockSignedIn(page));

test('la séance publiée présente 20 questions et exporte les réponses', async ({page}) => {
  const html = await readFile(new URL('../seances/index.html', import.meta.url), 'utf8');
  expect(html).toContain('M3-RAPPEL-2026-12-02');
  expect(html).not.toContain('MODELE-A-REMPLACER');
  await page.goto('/');
  await page.setContent(html);
  await page.locator('#questions details').evaluateAll(groups => groups.forEach(group => {group.open=true}));
  await expect(page.locator('main#questions section')).toHaveCount(20);
  await expect(page.getByRole('button', {name: 'Écouter option A'})).toHaveCount(4);
  await expect(page.getByRole('button', {name: 'Écouter / réécouter'})).toHaveCount(4);

  // The Korean audio contents must remain hidden before export.
  expect(await page.locator('main#questions').innerText()).not.toContain('이 책을 읽을 수 있어요.');
  expect(await page.locator('main#questions').innerText()).not.toContain('오늘 저는 부모님하고');

  await page.locator('main#questions section').nth(0).locator('input[type="radio"]').nth(2).check();
  await page.getByLabel('Réponse à la question 9').fill('어제 집에서 책을 읽었어요');
  await page.locator('main#questions section').nth(16).locator('input[type="radio"]').nth(1).check();

  const pending = page.waitForEvent('download');
  await page.getByRole('button', {name: 'Télécharger mes réponses'}).click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe('reponses-M3-RAPPEL-2026-12-02.md');
  const text = await readFile(await download.path(), 'utf8');
  expect(text).toContain('Séance : M3-RAPPEL-2026-12-02');
  expect(text).toContain('Réponse : 이 책을 읽을 수 있어요.');
  expect(text).toContain('Réponse : 어제 집에서 책을 읽었어요');
  expect(text).toContain('Réponse : Avec ses parents.');
  expect(text).toContain('Texte audio destiné au professeur : 오늘 저는 부모님하고');
  expect(text).toContain('Non répondu');
});

test('la séance ne publie ni les réponses personnelles ni un corrigé', async () => {
  const html = await readFile(new URL('../seances/index.html', import.meta.url), 'utf8');
  const declared = html.match(/const session=(\{.*?\});\s*const root/s);
  expect(declared).not.toBeNull();
  const session = JSON.parse(declared[1]);
  expect(session.questions).toHaveLength(20);
  expect(new Set(session.questions.map(q => q.id)).size).toBe(20);
  for (const q of session.questions) {
    expect(q.correct).toBeUndefined();
    expect(q.answer).toBeUndefined();
    expect(q.accepted).toBeUndefined();
    if (q.audioChoices) {
      expect(q.audioChoices).toHaveLength(4);
      expect(new Set(q.audioChoices).size).toBe(4);
    }
  }
});
