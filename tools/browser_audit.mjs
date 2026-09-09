import { chromium } from 'playwright-core';

const [url, screenshotPath, executablePath, viewportWidth = '1440', viewportHeight = '1100', screenshotDelay = '0'] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath, headless: true });
const page = await browser.newPage({ viewport: { width: Number(viewportWidth), height: Number(viewportHeight) } });
const consoleMessages = [];
const pageErrors = [];
page.on('console', message => consoleMessages.push(`${message.type()}: ${message.text()}`));
page.on('pageerror', error => pageErrors.push(error.message));
const response = await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
let modelState = 'not-applicable';
if (url.includes('#remote')) {
  try {
    await page.locator('#model-loading.loaded').waitFor({ timeout: 30000 });
    await page.waitForTimeout(700);
    modelState = 'loaded';
  } catch {
    modelState = await page.locator('#model-loading strong').textContent();
  }
}
if (Number(screenshotDelay) > 0) await page.waitForTimeout(Number(screenshotDelay));
await page.screenshot({ path: screenshotPath, fullPage: true });
const loaderPresent = await page.locator('#app-loader').count();
console.log(JSON.stringify({ status: response?.status(), modelState, loaderPresent, consoleMessages, pageErrors }, null, 2));
await browser.close();
