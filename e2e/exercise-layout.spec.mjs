import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {mockSignedIn} from './fixtures.mjs';
test('regroupe les exercices et suit les réponses lors de la reprise',async({page})=>{
 await mockSignedIn(page);
 const html=await readFile(new URL('../seances/index.html',import.meta.url),'utf8');
 await page.goto('/');await page.setContent(html);
 const groups=page.locator('#questions details');
 await expect(groups).toHaveCount(5);
 await expect(page.getByText('0 / 20 réponses')).toBeVisible();
 await expect(groups.first()).not.toHaveAttribute('open','');
 await groups.first().locator('summary').click();
 await groups.first().locator('input[type=radio]').first().check();
 await expect(page.getByText('1 / 20 réponses')).toBeVisible();
 await expect(groups.first().locator('.exercise-state')).toHaveText('1/4 répondu');
 await expect(groups.first().locator('.question-state').first()).toHaveText('Répondu');
 await page.reload();await page.setContent(html);
 await expect(page.getByText('1 / 20 réponses')).toBeVisible();
});
