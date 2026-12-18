const fs = require('node:fs');
const path = require('node:path');
const {fixture} = require('./export-fixture.cjs');
const output = path.resolve(process.argv[2] || 'export-verification');
fs.mkdirSync(output, {recursive: true});
const {exporter} = fixture();
for (const scope of ['full', 'students']) {
  for (const [format, ext] of [['Html','html'], ['Word','docx'], ['Excel','xlsx']]) {
    const file = path.join(output, scope + '.' + ext);
    fs.writeFileSync(file, exporter['build' + format + 'ExportDocument'](scope, ['first']));
  }
}
