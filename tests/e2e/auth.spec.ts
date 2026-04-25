import { test, expect } from '@playwright/test';

test('E2E: User can sign up and access dashboard', async ({ page }) => {
  // 1. Aller sur la page d'accueil
  await page.goto('/');
  
  // 2. Cliquer sur "S'inscrire"
  await page.click('a:has-text("S\'inscrire")');
  await expect(page).toHaveURL('/auth/signup');

  // 3. Remplir le formulaire d'inscription
  await page.fill('input[name="name"]', 'Test User');
  await page.fill('input[name="email"]', `test-${Date.now()}@example.com`);
  await page.fill('input[name="password"]', 'TestPassword123');
  await page.fill('input[name="passwordConfirm"]', 'TestPassword123');

  // 4. Soumettre le formulaire
  await page.click('button:has-text("S\'inscrire")');

  // 5. Attendre la redirection vers signin
  await page.waitForURL('/auth/signin*');
  
  // 6. Remplir signin
  const email = page.locator('input[name="email"]').inputValue();
  await page.fill('input[name="password"]', 'TestPassword123');
  
  // 7. Soumettre
  await page.click('button:has-text("Se connecter")');

  // 8. Vérifier qu'on est sur le dashboard
  await page.waitForURL('/app/dashboard');
  await expect(page.locator('h1')).toContainText('Bienvenue');
});

test('E2E: Demo user can sign in and view vaults', async ({ page }) => {
  // 1. Aller sur signin
  await page.goto('/auth/signin');

  // 2. Remplir avec les credentials de démo
  await page.fill('input[name="email"]', 'demo@coffrediscipline.com');
  await page.fill('input[name="password"]', 'password123');

  // 3. Soumettre
  await page.click('button:has-text("Se connecter")');

  // 4. Attendre le dashboard
  await page.waitForURL('/app/dashboard');
  
  // 5. Vérifier qu'on voit les coffres
  await expect(page.locator('text=Vacances d\'été')).toBeVisible();
  await expect(page.locator('text=Fonds d\'urgence')).toBeVisible();
});
