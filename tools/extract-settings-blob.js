// 提取设置中心 mega-blob（JSON.parse 内嵌资源）的英文串，按长度分批输出翻译输入文件。
const fs = require('fs');
const acorn = require('acorn');

const FILE = 'C:/Users/tengd/AppData/Local/Programs/Devin/resources/app/out/vs/workbench/devin-webapp-host/assets/chunk-entry-host-standalone-Dh57Zoxj.js';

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
function harvest(o, path, out) {
  for (const [k, v] of Object.entries(o)) {
    if (typeof v === 'string') { const p = path.concat(k).join('.'); if (!out[p]) out[p] = v; }
    else if (v && typeof v === 'object' && !Array.isArray(v)) harvest(v, path.concat(k), out);
  }
}

const code = fs.readFileSync(FILE, 'utf8');
const ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module' });
let mega = null, megaCount = 0;
walk(ast, (n) => {
  if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' &&
      n.callee.object.name === 'JSON' && n.callee.property.name === 'parse' &&
      n.arguments[0] && n.arguments[0].type === 'TemplateLiteral' && n.arguments[0].expressions.length === 0) {
    const raw = n.arguments[0].quasis.map((q) => q.value.cooked).join('');
    try {
      const obj = JSON.parse(raw);
      const flat = {};
      harvest(obj, [], flat);
      const c = Object.keys(flat).length;
      if (c > megaCount) { megaCount = c; mega = flat; }
    } catch (e) {}
  }
});
if (!mega) throw new Error('mega blob not found');
console.error('mega blob paths:', megaCount);

// 去掉已翻译的（按英文文本比对）
const corr = JSON.parse(fs.readFileSync('translations/corrections.json', 'utf8'));
const dom = JSON.parse(fs.readFileSync('translations/catalogs/dom-dict.json', 'utf8'));
const todo = [];
const seenText = new Set();
for (const [path, text] of Object.entries(mega)) {
  if (seenText.has(text)) continue;
  seenText.add(text);
  if (corr[text] || dom[text]) continue;
  // 跳过纯占位/复数变体后缀无需单独处理的交给翻译判断
  todo.push({ path, text });
}
console.error('unique untranslated:', todo.length);

// 排序：短文本优先（标签/按钮/导航），同长度按路径字母序（上下文相邻）
todo.sort((a, b) => a.text.length - b.text.length || a.path.localeCompare(b.path));

// 分批，每批约 100 条
const BATCH = 100;
const dir = 'translations/tmp-settings2';
let n = 0;
for (let i = 0; i < todo.length; i += BATCH) {
  const batch = todo.slice(i, i + BATCH);
  const obj = {};
  for (const b of batch) obj[b.path] = b.text;
  fs.writeFileSync(`${dir}/batch-${String(++n).padStart(2, '0')}.input.json`, JSON.stringify(obj, null, 2));
}
console.error('batches written:', n);
