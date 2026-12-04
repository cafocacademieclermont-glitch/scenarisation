const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function fixture() {
  const ctx = vm.createContext({window: {}, TextEncoder});
  for (const file of ['config.js', 'exports.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/editor', file), 'utf8'), ctx);
  }
  const state = {meta: {name: 'Énergie & scénario', learningDays: 0, learningHours: 1, learningMinutes: 0}, sessions: [
    {id: 'first', title: 'Premier', objectives: 'Objectif', notes: 'Note séance', activities: [
      {type: 'read', duration: 15, description: 'Lire', instructions: 'Consigne publique', notes: 'Note interne', tools: ['unknown-id']},
      {type: 'produce', duration: 45, description: 'Produire', instructions: 'Deuxième consigne'}]},
    {id: 'empty', title: 'Vide', activities: []},
    {id: 'last', title: 'Dernier', activities: [{type: 'investigate', duration: 20, instructions: 'Autre consigne'}]}
  ]};
  const label = value => String(value ?? '');
  const escapeHtml = value => label(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const exporter = ctx.window.LearningDesignerModules.createExports({
    getState: () => state, escapeHtml, totalSessionMinutes: s => s.activities.reduce((n,a) => n+a.duration,0),
    splitMinutesToPedagogicalTime: n => ({days:0,hours:Math.floor(n/60),minutes:n%60}), getDayHours: () => 7,
    labelForDeliveryMode:label,labelForSchoolSystem:label,labelForSchoolLevel:label,labelForType:label,
    labelForGroupMode:label,labelForTeachingMode:label,labelForSyncMode:label,labelForLocationMode:label,
    labelForEvaluationMode:label,aiasSummary:label,SELECTABLE_TOOLS_DATA:[],formatCompetencyLabel:label,
    defaultSessionTitle:label,slidersToString:label,formatCompetencyShortCode:label
  });
  return {exporter,state};
}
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
