import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';

const baseUrl = process.env.KAKU_PREVIEW_URL;
if (!baseUrl) throw new Error('KAKU_PREVIEW_URL is required.');

const routes = [
  ['intelligence-home', '/'],
  ['national-memory', '/national-memory'],
  ['knowledge-graph', '/knowledge-graph'],
  ['domains-economy', '/domains/economy'],
  ['business-marketplace', '/marketplace'],
  ['intelligence-hub', '/intelligence-hub'],
  ['projects-map', '/projects'],
  ['tourism', '/tourism'],
  ['sources', '/sources'],
  ['about', '/about'],
  ['admin-access-guard', '/admin'],
];

await mkdir('artifacts/visual-review', { recursive: true });
const browser = await chromium.launch({ headless: true });
const results = [];

try {
  for (const viewport of [
    { name: 'desktop', width: 1440, height: 1000 },
    { name: 'mobile', width: 390, height: 844, isMobile: true, hasTouch: true },
  ]) {
    for (const [name, path] of routes) {
      const page = await browser.newPage({
        viewport: { width: viewport.width, height: viewport.height },
        isMobile: viewport.isMobile || false,
        hasTouch: viewport.hasTouch || false,
        deviceScaleFactor: 1,
      });
      const errors = [];
      const consoleErrors = [];
      const failedResources = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('requestfailed', (request) => {
        failedResources.push({
          url: request.url(),
          resourceType: request.resourceType(),
          failure: request.failure()?.errorText || 'request failed',
        });
      });
      page.on('response', async (response) => {
        const request = response.request();
        if (request.resourceType() === 'script') {
          const contentType = response.headers()['content-type'] || '';
          if (!contentType.includes('javascript') && !contentType.includes('ecmascript')) {
            failedResources.push({
              url: response.url(),
              resourceType: 'script',
              status: response.status(),
              contentType,
            });
          }
        }
      });
      page.on('console', (message) => {
        if (message.type() === 'error') consoleErrors.push(message.text());
      });
      let responseStatus = null;
      try {
        const response = await page.goto(new URL(path, baseUrl).toString(), {
          waitUntil: 'commit',
          timeout: 30000,
        });
        responseStatus = response?.status() ?? null;
        await page.waitForFunction(() => Boolean(document.querySelector('#root')?.childElementCount), { timeout: 15000 }).catch(() => {});
        await page.waitForTimeout(1200);
        if (path === '/' && name === 'intelligence-home') {
          await page.evaluate(async () => {
            const images = Array.from(document.images);
            images.forEach((img) => { img.loading = 'eager'; });
            await Promise.all(images.map((img) => img.decode().catch(() => undefined)));
          });
        }
        if (path === '/admin') {
          const accessGuard = page.getByRole('heading', { name: 'Admin access required' });
          if (!(await accessGuard.count())) errors.push('Unauthenticated admin route did not show the access guard.');
          if (await page.getByText('Editorial & Security Audit Logs').count()) errors.push('Unauthenticated user can see admin console content.');
        }
        await page.screenshot({
          path: `artifacts/visual-review/${viewport.name}-${name}.png`,
          fullPage: true,
          animations: 'disabled',
          timeout: 20000,
        });
        if (path === '/' && viewport.name === 'mobile') {
          const menuToggle = page.getByRole('button', { name: 'Open navigation menu' });
          if (!(await menuToggle.count())) {
            errors.push('Mobile navigation toggle is missing.');
          } else {
            await menuToggle.click();
            const mobileNavigation = page.getByRole('navigation', { name: 'Mobile navigation' });
            if (!(await mobileNavigation.count())) {
              errors.push('Mobile navigation panel did not open.');
            } else {
              await mobileNavigation.getByRole('button', { name: 'National Memory' }).click();
              await page.waitForTimeout(250);
              const currentPath = await page.evaluate(() => window.location.pathname);
              if (currentPath !== '/national-memory') errors.push(`Mobile navigation failed to route: ${currentPath}`);
            }
          }
        }
        if (path === '/' && viewport.name === 'desktop') {
          const summary = page.locator('.kaku-nav-dropdown summary');
          if (!(await summary.count())) {
            errors.push('Desktop discovery dropdown is missing.');
          } else {
            await summary.focus();
            await summary.press('Enter');
            const isOpen = await page.locator('.kaku-nav-dropdown').evaluate((element) => element.open);
            if (!isOpen) errors.push('Desktop discovery dropdown did not open with the keyboard.');
            await page.locator('.kaku-nav-dropdown-menu').getByRole('button', { name: 'Tourism' }).click();
            await page.waitForTimeout(250);
            const currentPath = await page.evaluate(() => window.location.pathname);
            if (currentPath !== '/tourism') errors.push(`Desktop discovery dropdown failed to route: ${currentPath}`);
          }
        }
        if (name === 'domains-economy') {
          const contributionButton = page.getByRole('button', { name: /Submit Knowledge \/ Listing/i });
          if (await contributionButton.count()) {
            await contributionButton.click();
            await page.waitForTimeout(350);
            await page.screenshot({
              path: `artifacts/visual-review/${viewport.name}-contribution-evidence-form.png`,
              fullPage: true,
              animations: 'disabled',
              timeout: 20000,
            });
            const dialog = page.getByRole('dialog');
            const scrollPanel = dialog.locator(':scope > div');
            await scrollPanel.evaluate((element) => { element.scrollTop = element.scrollHeight; });
            await page.waitForTimeout(250);
            await page.screenshot({
              path: `artifacts/visual-review/${viewport.name}-contribution-evidence-form-bottom.png`,
              fullPage: false,
              animations: 'disabled',
              timeout: 20000,
            });
          }
        }
      } catch (error) {
        errors.push(error instanceof Error ? error.message : String(error));
      }
      results.push({
        viewport: viewport.name,
        route: path,
        screenshot: `${viewport.name}-${name}.png`,
        responseStatus,
        pageErrors: errors,
        consoleErrors,
        failedResources,
      });
      await page.close();
    }
  }
} finally {
  await browser.close();
}

await writeFile(
  'artifacts/visual-review/results.json',
  JSON.stringify({ baseUrl, capturedAt: new Date().toISOString(), results }, null, 2),
);
const failed = results.filter((result) => result.responseStatus !== 200 || result.pageErrors.length > 0 || result.failedResources.length > 0);
console.log(JSON.stringify({ captured: results.length, failed: failed.length, failures: failed }, null, 2));
if (failed.length > 0) process.exitCode = 1;
