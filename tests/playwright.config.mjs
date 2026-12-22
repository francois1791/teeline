// Réglages des tests dans le navigateur (Playwright).
// Chromium tourne partout ; WebKit (le moteur de Safari) se lance sur le Mac : « npx playwright install webkit » une fois.
import { defineConfig, devices } from '@playwright/test';

const PORT = +(process.env.TEE_PORT || 8765);
const IPHONE = devices['iPhone 15']; // 393 × 852 points, écran tactile
const { defaultBrowserType, ...iphone } = IPHONE;

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'resultats',
  timeout: 180_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: +(process.env.TEE_WORKERS || 2),
  retries: 0,
  reporter: [['list'], ['html', { outputFolder: 'rapport-playwright', open: 'never' }]],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
    permissions: ['geolocation'],
    geolocation: { latitude: 43.49178, longitude: -1.54502, accuracy: 5 }, // club-house du Golf du Phare
    // La bienvenue (lot 122) couvre l'accueil au premier lancement : les essais partent d'un téléphone qui l'a déjà passée et a déjà ouvert une page.
    // 19-fil.spec.mjs l'essaie pour elle-même, avec test.use({ storageState: undefined }).
    storageState: { cookies: [], origins: [{ origin: `http://127.0.0.1:${PORT}`, localStorage: [{ name: 'tee.bienvenue', value: '2' }] }] },
    serviceWorkers: 'block',   // les tests hors ligne le réactivent
    screenshot: 'only-on-failure',
    trace: 'off',
    actionTimeout: 15_000,   // un bouton qui a changé de place se voit en 15 secondes, pas au bout des 3 minutes d'un essai
  },
  projects: [
    // Sur un serveur sans carte graphique (Linux), la 3D est calculée par le processeur (SwiftShader) ; sur le Mac, la vraie carte graphique sert.
    { name: 'chromium', use: { ...iphone, browserName: 'chromium', deviceScaleFactor: 1,
      launchOptions: { args: process.platform === 'linux' ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : [] } } },
    { name: 'webkit', use: { ...IPHONE } },
  ],
  // jamais un serveur déjà ouvert : il pourrait servir une autre copie de l'app, et les tests réussiraient sur la mauvaise version
  webServer: { command: 'node outils/serveur.mjs', url: `http://127.0.0.1:${PORT}/beta/`, reuseExistingServer: false, timeout: 20_000 },
});
