// 合并 tmp-appr3 的翻译输出到 corrections.json，带质量校验。
const fs = require('fs');

const dir = 'translations/' + (process.argv.find(a=>a.startsWith('--dir='))||'--dir=tmp-appr4').slice(6);
const outs = fs.readdirSync(dir).filter((f) => f.endsWith('.output.json')).sort();
if (!outs.length) { console.error('no output files yet'); process.exit(1); }

const KEEP_EN = /Devin|DeepWiki|Cascade|Autopilot|MCP|ACU|Slack|GitHub|GitLab|Bitbucket|Azure DevOps|xAI|OpenAI|Anthropic|Google|Microsoft|Perforce/;
const problems = [];
const merged = {};
let total = 0, keptEnglish = 0, dupConflict = 0;

for (const f of outs) {
  let obj;
  try { obj = JSON.parse(fs.readFileSync(dir + '/' + f, 'utf8')); }
  catch (e) { problems.push(f + ': invalid JSON'); continue; }
  for (const [en, zh] of Object.entries(obj)) {
    total++;
    if (typeof zh !== 'string' || !zh) { problems.push(f + ': empty translation for ' + JSON.stringify(en)); continue; }
    if (en === zh) { keptEnglish++; continue; } // 有意保留英文，不入词典
    // 占位符校验
    const phEn = (en.match(/\{\{[^}]+\}\}/g) || []).sort().join(',');
    const phZh = (zh.match(/\{\{[^}]+\}\}/g) || []).sort().join(',');
    if (phEn !== phZh) { problems.push(`${f}: placeholder mismatch ${JSON.stringify(en)}: [${phEn}] vs [${phZh}]`); continue; }
    // 品牌名丢失校验
    const brands = en.match(/Devin|DeepWiki|Cascade|Autopilot|Slack|GitHub|GitLab|Bitbucket/g) || [];
    for (const b of brands) if (!zh.includes(b)) problems.push(`${f}: brand '${b}' lost in ${JSON.stringify(en)} -> ${JSON.stringify(zh)}`);
    // 译文不应含英文占位语义键残留
    if (/[\u4e00-\u9fff]/.test(zh) === false && /[a-zA-Z]/.test(zh)) { keptEnglish++; continue; } // 无中文，视为保留英文
    if (merged[en] && merged[en] !== zh) { dupConflict++; problems.push(`conflict: ${JSON.stringify(en)}: '${merged[en]}' vs '${zh}' (${f})`); continue; }
    merged[en] = zh;
  }
}
console.error('files:', outs.length, 'total entries:', total, 'usable:', Object.keys(merged).length, 'kept-english:', keptEnglish, 'conflicts:', dupConflict);
if (problems.length) {
  console.error('problems (' + problems.length + '):');
  for (const p of problems.slice(0, 30)) console.error('  ' + p);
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
