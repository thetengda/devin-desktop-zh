// 从 webapp chunk 提取所有英文 UI 字符串（不限于顶层组装的命名空间）。
// 输出: { text: [path1, path2, ...] } —— 供翻译优先级排序与 DOM 词典使用。
const fs = require('fs');
const path = require('path');
const acorn = require('acorn');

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

// 判断字符串是否像 UI 英文（排除纯占位、URL、CSS、代码符号）
function looksLikeUi(s) {
  if (!s || s.length < 2 || s.length > 500) return false;
  if (!/[a-zA-Z]/.test(s)) return false;
  if (/^(https?|mailto|tel|data|blob):/.test(s)) return false;
  if (/^[\w-]+\.(js|css|png|svg|woff2?|ttf|json|map)$/.test(s)) return false;
  if (/^[\s\w$-]*$/.test(s) && s.length < 3) return false;
  if (/^(--|\.|#|@|\/|\|`)/.test(s)) return false;
  if (/[{}<>]/.test(s) && !/\{\{?[\w]/.test(s)) return false; // 允许 {{placeholder}}，排除 html/模板碎片
  if (!/[\s]/.test(s) && !/^[A-Z][A-Za-z&' -]{1,40}$/.test(s)) {
    // 无空格时只允许短标签式单词
    if (!/^[A-Za-z][A-Za-z'&-]{1,30}$/.test(s)) return false;
  }
  if (/^[a-z][a-zA-Z0-9]*$/.test(s) && s.length > 1) return false; // camelCase 键样串
  return true;
}

function extractFile(file) {
  const code = fs.readFileSync(file, 'utf8');
  const ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module' });
  // 收集 X={...} 赋值中的字符串字面量，带上下文路径
  const assignNodes = new Map();
  walk(ast, (node) => {
    if (node.type === 'AssignmentExpression' && node.operator === '=' &&
        node.left.type === 'Identifier' && node.right.type === 'ObjectExpression') {
      if (/^[A-Za-z_$][\w$]{0,3}$/.test(node.left.name)) {
        assignNodes.set(node.left.name, node.right);
      }
    }
  });
  const results = new Map(); // text -> Set(paths)
  function add(text, path) {
    if (!looksLikeUi(text)) return;
    if (!results.has(text)) results.set(text, new Set());
    results.get(text).add(path);
  }
  function resolveObject(node, seen, path) {
    for (const prop of node.properties) {
      if (prop.type !== 'Property') continue;
      const key = propKey(prop);
      if (!key) continue;
      const v = prop.value;
      const lit = literalValue(v);
      const p = path.concat(key);
      if (lit !== undefined) { add(lit, p.join('.')); continue; }
      if (v.type === 'Identifier' && assignNodes.has(v.name) && !seen.has(v.name)) {
        seen.add(v.name);
        resolveObject(assignNodes.get(v.name), seen, p);
        seen.delete(v.name);
        continue;
      }
      if (v.type === 'ObjectExpression') resolveObject(v, seen, p);
    }
  }
  for (const [name, node] of assignNodes) {
    resolveObject(node, new Set([name]), [name]);
  }
  return results;
}

function main() {
  const files = process.argv.slice(2);
  const out = {};
  for (const f of files) {
    const r = extractFile(f);
    for (const [text, paths] of r) {
      if (!out[text]) out[text] = [];
      out[text].push(...[...paths].slice(0, 2));
    }
  }
  const arr = Object.entries(out).map(([text, paths]) => ({ text, paths: paths.slice(0, 4) }));
  arr.sort((a, b) => a.text.localeCompare(b.text));
  fs.writeFileSync('translations/webapp-strings-en.json', JSON.stringify(arr, null, 2));
  console.error('extracted', arr.length, 'unique strings from', files.length, 'files');
}
main();
