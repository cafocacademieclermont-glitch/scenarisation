const { test } = require('node:test');
const assert = require('node:assert/strict');
const {fixture} = require('./export-fixture.cjs');

const decode = bytes => new TextDecoder().decode(bytes);

test('full exports preserve palette, notes, order and scope', () => {
  const {exporter} = fixture();
  const html = exporter.buildHtmlExportDocument('full', ['first']);
  const word = decode(exporter.buildWordExportDocument('full', ['first']));
  const excel = decode(exporter.buildExcelExportDocument('full', ['first']));
  assert.match(html, /#5bddd3/);
  assert.match(html, /15–60 min/);
  assert.match(html, /print-color-adjust: exact/);
  assert.match(word, /w:fill="5BDDD3"/);
  assert.match(word, /15–60 min/);
  assert.match(excel, /FF5BDDD3/);
  assert.match(excel, /name="Chronologie"/);
  assert.match(excel, /name="Séances"/);
  assert.match(excel, /name="Analyse"/);
  assert.match(excel, /r="H2" s="2" t="n"><v>15<\/v>/);
  for (const output of [html,word,excel]) {
    assert.match(output, /Note interne/);
    assert.match(output, /unknown-id/);
    assert.doesNotMatch(output, /Autre consigne/);
  }
});

test('student exports do not disclose internal notes or competencies', () => {
  const {exporter} = fixture();
  for (const format of ['Html','Word','Excel']) {
    const value = exporter['build'+format+'ExportDocument']('students',['first']);
    const output = typeof value === 'string' ? value : decode(value);
    assert.match(output,/Consigne publique/);
    assert.doesNotMatch(output,/Note interne|Note séance|unknown-id|Autre consigne/);
  }
});

test('empty sessions and empty selection remain exportable', () => {
  const {exporter} = fixture();
  for (const ids of [[],['empty']]) {
    assert.doesNotThrow(() => exporter.buildWordExportDocument('full',ids));
    assert.doesNotThrow(() => exporter.buildExcelExportDocument('full',ids));
    assert.doesNotThrow(() => exporter.buildHtmlExportDocument('full',ids));
  }
});

test('PDF print uses HTML payload but a sanitized PDF title', async () => {
  const fs = require('node:fs');
  const vm = require('node:vm');
  const path = require('node:path');
  const source = fs.readFileSync(path.join(__dirname, '../js/interface.js'), 'utf8');
  const start = source.indexOf('function getExportPayload(');
  const end = source.indexOf('window.learningDesignerOpenExport', start);
  assert.ok(start >= 0 && end > start);
  const {exporter, state} = fixture();
  let printed = false, html = '';
  const popup = {
    document: {open() {}, write(value) {html = value;}, close() {}, fonts: {ready: Promise.resolve()}},
    focus() {}, print() {printed = true;}
  };
  const ctx = vm.createContext({
    window: {open: () => popup}, state, exportScope: 'full', exportSessionIds: ['first'],
    exportFilenameInput: {value: 'Mon scénario.pdf'},
    normalizeExportScope: scope => scope,
    buildHtmlExportDocument: exporter.buildHtmlExportDocument
  });
  vm.runInContext(source.slice(start, end), ctx);
  const payload = ctx.getExportPayload('pdf');
  assert.match(payload.filename, /\.html$/);
  assert.match(payload.printFilename, /\.pdf$/);
  assert.match(payload.type, /^text\/html/);
  assert.equal(ctx.getExportFilename('pdf'), 'Mon scénario.pdf');
  await ctx.exportDesign('pdf');
  assert.equal(popup.document.title, 'Mon scénario');
  assert.equal(popup.opener, null);
  assert.ok(printed);
  assert.match(html, /Consigne publique/);
  assert.doesNotMatch(html, /Autre consigne/);
});
