const fs = require('fs'), path = require('path');
const { validPair } = require('../lib/rules');
function loadDictionary() {
  const dict = {};
  const files = [];
  if (process.env.DEVIN_ZH_INCLUDE_MACHINE === '1') files.push('api-zh.json');
  files.push('built-in.json', 'workbench-zh.json', 'corrections.json');
  for (const file of files) {
    Object.assign(dict, JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'translations', file), 'utf8')));
  }
  for (const [en, zh] of Object.entries(dict)) if (!validPair(en, zh)) throw new Error('词典占位符不一致：' + en);
  return dict;
}
module.exports = { loadDictionary };
