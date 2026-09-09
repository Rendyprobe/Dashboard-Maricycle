import { chromium } from 'playwright-core';

const [url, executablePath] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath, headless: true });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', error => errors.push(error.message));
await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
const first = await page.locator('#edge-latency').textContent();
await page.waitForTimeout(3000);
const second = await page.locator('#edge-latency').textContent();
await page.waitForTimeout(1600);
const third = await page.locator('#edge-latency').textContent();
console.log(JSON.stringify({ first, second, third, changed: new Set([first, second, third]).size > 1, errors }, null, 2));
await browser.close();
