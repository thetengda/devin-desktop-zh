// 翻译质量门：宁可少翻，也不接受明显错译。
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const dom = JSON.parse(fs.readFileSync(path.join(root, 'translations/catalogs/dom-dict.json'), 'utf8'));
const nls = JSON.parse(fs.readFileSync(path.join(root, 'translations/main.i18n.json'), 'utf8')).contents || {};
const reviewedFile = path.join(root, 'translations/reviewed-dom.json');
const reviewed = fs.existsSync(reviewedFile) ? new Set(JSON.parse(fs.readFileSync(reviewedFile, 'utf8'))) : new Set();

const errors = [];
function checkPair(where, en, zh) {
  if (typeof zh !== 'string' || !zh.trim()) errors.push(`${where}: 空译文`);
  if (/自动驾驶/.test(zh)) errors.push(`${where}: Autopilot 是产品名，不能译作“自动驾驶”`);
  if (/致谢/.test(zh)) errors.push(`${where}: credits 是额度，不能译作“致谢”`);
  if (/级联/.test(zh)) errors.push(`${where}: Cascade 是产品名，不能译作“级联”`);
  if (/超级补全/.test(zh)) errors.push(`${where}: Supercomplete 是产品名，不能译作“超级补全”`);
  if (/\bMCP\b/.test(en) && !/MCP/.test(zh)) errors.push(`${where}: MCP 必须保留`);
  if (/\bACU\b/.test(en) && !/ACU/.test(zh)) errors.push(`${where}: ACU 必须保留`);
  if (en.includes('&&')) {
    const src = en.match(/&&(.)/);
    const dst = zh.match(/&&(.)/);
    if (!dst) errors.push(`${where}: 菜单助记符 && 丢失`);
    else if (src && src[1].toLowerCase() !== dst[1].toLowerCase()) errors.push(`${where}: 菜单助记符字母不一致`);
  }
  if (/\{\d+\}/.test(en) || /[A-Za-z] [A-Za-z]/.test(en)) {
    const a = new Set(en.match(/\{\d+\}/g) || []);
    const b = new Set(zh.match(/\{\d+\}/g) || []);
    if (a.size || b.size) {
      const missing = [...a].filter(x => !b.has(x));
      const extra = [...b].filter(x => !a.has(x));
      if (missing.length || extra.length) errors.push(`${where}: 占位符不一致 missing=${missing.join(',')} extra=${extra.join(',')}`);
    }
  }
}

for (const [en, zh] of Object.entries(dom)) {
  checkPair(`dom:${en}`, en, zh);
  if (en.length > 160 && !reviewed.has(en)) errors.push(`dom:${en.slice(0, 80)}…: 长句必须人工 reviewed 后才能收录`);
}
for (const [mod, entries] of Object.entries(nls)) {
  for (const [key, zh] of Object.entries(entries)) {
    // keyed NLS 的 key 是标识符，不能当英文原文校验；仍检查全局禁用词。
    checkPair(`nls:${mod}/${key}`, key, zh);
  }
}

if (errors.length) {
  console.error(errors.slice(0, 80).join('\n'));
  console.error(`\n${errors.length} translation quality errors`);
  process.exit(1);
}
console.log('translation quality checks passed');
