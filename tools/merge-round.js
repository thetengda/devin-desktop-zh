// 通用轮次合并（--dir=tmp-apprN）：input 键为路径，output 键为路径；按路径连接得到 en->zh，再做质量校验并合并进 corrections.json。
const fs = require('fs');

const dir = 'translations/' + ((process.argv.find(a=>a.startsWith('--dir='))||'--dir=tmp-appr4').slice(6));
const outs = fs.readdirSync(dir).filter((f) => f.endsWith('.output.json')).sort();
if (!outs.length) { console.error('no output files yet'); process.exit(1); }

const problems = [];
const merged = {};
let total = 0, keptEnglish = 0, dupConflict = 0, missingInput = 0;

for (const f of outs) {
  const inFile = f.replace('.output.json', '.input.json');
  let inp, out;
  try {
    inp = JSON.parse(fs.readFileSync(dir + '/' + inFile, 'utf8'));
    out = JSON.parse(fs.readFileSync(dir + '/' + f, 'utf8'));
  } catch (e) { problems.push(f + ': invalid JSON'); continue; }
  for (const [path, zh] of Object.entries(out)) {
    const en = inp[path];
    if (en === undefined) { missingInput++; problems.push(f + ': output key not in input: ' + path); continue; }
    total++;
    if (typeof zh !== 'string' || !zh) { problems.push(f + ': empty translation for ' + JSON.stringify(en)); continue; }
    if (en === zh) { keptEnglish++; continue; }
    // 占位符校验（en 是真实英文原文）
    const phEn = (en.match(/\{\{[^}]+\}\}/g) || []).sort().join(',');
    const phZh = (zh.match(/\{\{[^}]+\}\}/g) || []).sort().join(',');
    if (phEn !== phZh) { problems.push(`${f}: placeholder mismatch ${JSON.stringify(en)}: [${phEn}] vs [${phZh}]`); continue; }
    // 品牌名丢失校验
    const brands = en.match(/Devin|DeepWiki|Cascade|Autopilot|Slack|GitHub|GitLab|Bitbucket/g) || [];
    for (const b of brands) if (!zh.includes(b)) problems.push(`${f}: brand '${b}' lost in ${JSON.stringify(en)} -> ${JSON.stringify(zh)}`);
    if (!/[\u4e00-\u9fff]/.test(zh) && /[a-zA-Z]/.test(zh)) { keptEnglish++; continue; }
    if (merged[en] && merged[en] !== zh) { dupConflict++; problems.push(`conflict: ${JSON.stringify(en)}: '${merged[en]}' vs '${zh}' (${f})`); continue; }
    merged[en] = zh;
  }
}
console.error('files:', outs.length, 'total:', total, 'usable:', Object.keys(merged).length, 'kept-english:', keptEnglish, 'conflicts:', dupConflict, 'missing-input:', missingInput);
if (problems.length) {
  console.error('problems (' + problems.length + '):');
  for (const p of problems.slice(0, 40)) console.error('  ' + p);
}
if (process.argv.includes('--write') && Object.keys(merged).length) {
  const corr = JSON.parse(fs.readFileSync('translations/corrections.json', 'utf8'));
  let added = 0, conflicts = 0;
  for (const [en, zh] of Object.entries(merged)) {
    if (corr[en] && corr[en] !== zh) { conflicts++; console.error('corr-conflict: ' + JSON.stringify(en) + ': existing=' + corr[en] + ' new=' + zh); continue; }
    if (!corr[en]) added++;
    corr[en] = zh;
  }
  fs.writeFileSync('translations/corrections.json', JSON.stringify(corr, null, 2) + '\n');
  console.error('merged into corrections.json: +' + added + ', conflicts skipped: ' + conflicts + ', total now: ' + Object.keys(corr).length);
}
