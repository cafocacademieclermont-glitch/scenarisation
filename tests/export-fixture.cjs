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

module.exports = {fixture};
