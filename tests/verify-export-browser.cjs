const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');

async function main() {
  const output = path.resolve(process.argv[2] || 'export-verification');
  const browser = await chromium.launch({
    ...(process.env.CHROMIUM_PATH ? {executablePath: process.env.CHROMIUM_PATH} : {})
  });
  try {
    for (const scope of ['full', 'students']) {
      const page = await browser.newPage({viewport: {width: 1000, height: 900}});
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(pathToFileURL(path.join(output, scope + '.html')).href);
      await page.evaluate(() => document.fonts.ready);
      const content = await page.locator('body').innerText();
      assert.match(content, /Énergie & scénario/);
      assert.match(content, /Consigne publique/);
      assert.doesNotMatch(content, /Autre consigne/);
      if (scope === 'full') {
        assert.match(content, /Note interne/);
        assert.equal(await page.locator('.timeline span').count(), 2);
        assert.equal(await page.locator('.activity-header').first().evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(91, 221, 211)');
      } else {
        assert.doesNotMatch(content, /Note interne|Note séance|unknown-id/);
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Horizontal overflow');
      await page.screenshot({path: path.join(output, scope + '.png'), fullPage: true});
      await page.emulateMedia({media: 'print'});
      await page.pdf({path: path.join(output, scope + '-browser.pdf'), preferCSSPageSize: true, printBackground: true});
      assert.deepEqual(errors, []);
      await page.close();
      console.log(scope + ': HTML, layout and PDF verified');
    }
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
