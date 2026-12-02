import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {mockSignedIn} from './fixtures.mjs';
test.beforeEach(async({page})=>mockSignedIn(page));
test('une séance autonome exporte les réponses pour le professeur',async({page})=>{
  const source=await readFile(new URL('../seances/modele.html',import.meta.url),'utf8');
  const html=source.replace("id:'MODELE-A-REMPLACER',title:'Séance à préparer',questions:[]","id:'test',title:'Test',questions:[{id:'q1',prompt:'Question de test'},{id:'q2',prompt:'Choix de test',choices:['Premier','Deuxième']}]");
  await page.goto('/');
  await page.setContent(html);
  await page.getByLabel('Réponse à la question 1').fill('Ma réponse');
  await page.getByLabel('Deuxième').check();
  const pending=page.waitForEvent('download');
  await page.getByRole('button',{name:'Télécharger mes réponses'}).click();
  const download=await pending;
  expect(download.suggestedFilename()).toBe('reponses-test.md');
  const text=await readFile(await download.path(),'utf8');
  expect(text).toContain('Réponse : Ma réponse');
  expect(text).toContain('Réponse : Deuxième');
});
test('les choix audio restent masqués et figurent dans les réponses exportées',async({page})=>{
  const source=await readFile(new URL('../seances/modele.html',import.meta.url),'utf8');
  const html=source.replace("id:'MODELE-A-REMPLACER',title:'Séance à préparer',questions:[]","id:'audio-test',title:'Test',questions:[{id:'q',prompt:'Choisir',audioChoices:['하나','둘']}]");
  await page.goto('/');await page.setContent(html);
  await expect(page.getByText('하나')).toHaveCount(0);
  await page.getByLabel('Option B').check();
  const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Télécharger mes réponses'}).click();
  expect(await readFile(await (await pending).path(),'utf8')).toContain('Réponse : 둘');
});
