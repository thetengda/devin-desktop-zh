// 遍历 webapp 所有 JS chunk，提取对象字面量中的英文 UI 字符串。
// 输出 translations/webapp-strings-en.json: [{text, paths[], file}]
const fs = require('fs');
const path = require('path');
const acorn = require('acorn');

const ASSETS = process.argv[2] || 'C:/Users/tengd/AppData/Local/Programs/Devin/resources/app/out/vs/workbench/devin-webapp-host/assets';

function propKey(node) {
  if (node.computed) return undefined;
  return node.key.type === 'Identifier' ? node.key.name
    : node.key.type === 'Literal' ? String(node.key.value) : undefined;
}
function literalValue(node) {
  if (!node) return undefined;
  if (node.type === 'Literal' && typeof node.value === 'string') return node.value;
  if (node.type === 'TemplateLiteral' && node.expressions.length === 0) {
    return node.quasis.map((q) => q.value.cooked).join('');
  }
  return undefined;
}
function walk(node, cb) {
  if (!node || typeof node.type !== 'string') return;
  cb(node);
  for (const key of Object.keys(node)) {
    if (['type', 'range', 'start', 'end', 'loc'].includes(key)) continue;
    const v = node[key];
    if (Array.isArray(v)) v.forEach((c) => c && typeof c.type === 'string' && walk(c, cb));
    else if (v && typeof v.type === 'string') walk(v, cb);
  }
}
function looksLikeUi(s) {
  if (!s || s.length < 2 || s.length > 300) return false;
  if (!/[a-zA-Z]/.test(s)) return false;
  if (/^(https?|mailto|tel|data|blob):/.test(s)) return false;
  if (/^[\w-]+\.(js|css|png|svg|woff2?|ttf|json|map|mp3|webp)($|\?)/.test(s)) return false;
  if (/^(--|\.|#|@|\/|\|`)/.test(s)) return false;
  if (/[<>]/.test(s)) return false;
  if (/\{[a-z]/i.test(s) && !/\{\{?[\w]/.test(s)) return false;
  if (/^[a-z][a-zA-Z0-9]*$/.test(s)) return false; // camelCase 键
  if (/^[A-Z][A-Z0-9_]+$/.test(s)) return false; // 常量
  if (!/[\s]/.test(s) && s.length > 40) return false;
  if (/^\d/.test(s)) return false;
  return true;
}

const out = new Map();
const files = fs.readdirSync(ASSETS).filter((f) => f.endsWith('.js'));
let parsed = 0, failed = 0;
for (const f of files) {
  const fp = path.join(ASSETS, f);
  let ast;
  try {
    ast = acorn.parse(fs.readFileSync(fp, 'utf8'), { ecmaVersion: 'latest', sourceType: 'module' });
  } catch (e) { failed++; continue; }
  parsed++;
  walk(ast, (node) => {
    if (node.type !== 'Property') return;
    const key = propKey(node);
    if (!key || !/^[a-zA-Z]/.test(key)) return;
    const v = literalValue(node.value);
    if (v === undefined || !looksLikeUi(v)) return;
    if (!out.has(v)) out.set(v, { text: v, keys: new Set(), files: new Set() });
    const rec = out.get(v);
    rec.keys.add(key);
    if (rec.files.size < 3) rec.files.add(f.slice(0, 40));
  });
  if (parsed % 400 === 0) console.error('  parsed', parsed, '/', files.length);
}
const arr = [...out.values()].map((r) => ({
  text: r.text,
  keys: [...r.keys].slice(0, 3),
  files: [...r.files],
}));
arr.sort((a, b) => a.text.localeCompare(b.text));
fs.writeFileSync('translations/webapp-strings-en.json', JSON.stringify(arr, null, 2));
console.error('done. parsed', parsed, 'failed', failed, 'unique strings:', arr.length);
