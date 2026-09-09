import { chromium } from 'playwright-core';

const [baseUrl, executablePath] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath, headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on('console', message => {
  if (['error','warning'].includes(message.type())) errors.push(`${message.type()}: ${message.text()}`);
});
page.on('pageerror', error => errors.push(`page: ${error.message}`));

await page.goto(`${baseUrl}/#operations`, { waitUntil: 'networkidle', timeout: 60000 });
const routeChecks = {};
for (const route of ['overview','operations','trends','ai','automation','predictive','mission','maintenance','reports']) {
  if (['automation','predictive'].includes(route)) await page.locator(`.page-view:not([hidden]) [data-intel-page="${route}"]`).click();
  else await page.locator(`[data-page="${route}"]`).click();
  routeChecks[route] = await page.locator(`[data-view="${route}"]`).isVisible();
}

await page.locator('[data-page="operations"]').click();
await page.locator('#incident-scenario').selectOption('comms');
const criticalParts = await page.locator('[data-op-part].critical').count();
await page.locator('#incident-scenario').selectOption('normal');
const normalAlarmCount = await page.locator('#operations-alarm-count').textContent();
await page.locator('#incident-scenario').selectOption('compactor');
const compactorWarningParts = await page.locator('[data-op-part].warning').count();
const compactorImpactedParts = await page.locator('[data-op-part].impacted').count();
const warningPaths = await page.locator('[data-flow-path].flow-warning').count();
await page.locator('[data-op-part="compactor"]').click();
const detailTitle = await page.locator('#dialog-title').textContent();
const detailStatus = await page.locator('#detail-status').textContent();
await page.locator('#detail-dialog .dialog-close').click();
await page.locator('#incident-scenario').selectOption('turbine');
const turbineImpactedParts = await page.locator('[data-op-part].impacted').count();

await page.locator('[data-page="ai"]').click();
await page.locator('#copilot-query').fill('Summarize unit condition');
await page.locator('#copilot-form button').click();
const aiMessageCount = await page.locator('.copilot-message.user').count();

await page.locator('[data-page="remote"]').click();
await page.locator('#model-loading.loaded').waitFor({ timeout: 30000 });
await page.locator('[data-model-style="solid"]').click();
const solidMode = await page.locator('#model-viewport').evaluate(node => node.classList.contains('solid-view'));
await page.locator('[data-model-style="xray"]').click();
const xrayMode = await page.locator('#model-viewport').evaluate(node => node.classList.contains('xray-view'));
await page.locator('[data-model-style="blueprint"]').click();
const blueprintMode = await page.locator('#model-viewport').evaluate(node => node.classList.contains('blueprint-view'));
await page.locator('#safety-confirm').check();
await page.locator('#arm-button').click();
const armedText = await page.locator('#control-lock').textContent();
const throttleEnabled = await page.locator('#throttle').isEnabled();
const joystick = page.locator('#joystick-right');
const box = await joystick.boundingBox();
if (box) {
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * .76, box.y + box.height * .24);
  await page.waitForTimeout(1200);
}
const surgeWhileHeld = await page.locator('#surge-value').textContent();
const swayWhileHeld = await page.locator('#sway-value').textContent();
const offsetWhileHeld = await page.locator('#offset-value').textContent();
await page.mouse.up();
const leftStick = page.locator('#joystick-left');
const leftBox = await leftStick.boundingBox();
if (leftBox) {
  await page.mouse.move(leftBox.x + leftBox.width / 2, leftBox.y + leftBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(leftBox.x + leftBox.width * .75, leftBox.y + leftBox.height * .25);
  await page.waitForTimeout(700);
}
const yawWhileHeld = await page.locator('#yaw-value').textContent();
const heaveWhileHeld = await page.locator('#heave-value').textContent();
const headingMoved = await page.locator('#heading-value').textContent();
await page.mouse.up();
await page.locator('#remote-stop').click();
const stoppedText = await page.locator('#control-lock').textContent();

console.log(JSON.stringify({ routeChecks, criticalParts, normalAlarmCount, compactorWarningParts, compactorImpactedParts, warningPaths, detailTitle, detailStatus, turbineImpactedParts, aiMessageCount, solidMode, xrayMode, blueprintMode, armedText, throttleEnabled, surgeWhileHeld, swayWhileHeld, offsetWhileHeld, yawWhileHeld, heaveWhileHeld, headingMoved, stoppedText, errors }, null, 2));
await browser.close();
