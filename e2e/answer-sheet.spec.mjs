import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
test('télécharge une feuille de réponses utilisable par un professeur',async({page})=>{
  await page.goto('/#today');
  const downloadPromise=page.waitForEvent('download');
  await page.getByRole('button',{name:'Télécharger ma feuille de réponses'}).click();
  const download=await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^reponses-coreen-\d{4}-\d{2}-\d{2}\.md$/);
  const text=await readFile(await download.path(),'utf8');
  expect(text).toContain('Réponse : Non répondu');
  expect(text).toContain('## ');
});
