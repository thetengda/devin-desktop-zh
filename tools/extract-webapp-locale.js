// 从 Devin webapp chunk 递归提取结构化英文 locale 目录。
// rolldown 输出形态：
//   var A={key:`str`},B={sub:{...}}; function f(){A={...};...; X={ns1:A,ns2:{inner:B}}}
// 对象属性值可能是：模板字符串、字符串字面量、引用其他对象的标识符、内联对象。
const fs = require('fs');
const path = require('path');
const acorn = require('acorn');

function findStandaloneChunk(assetsDir) {
  const f = fs.readdirSync(assetsDir).find((x) => x.startsWith('chunk-entry-host-standalone') && x.endsWith('.js'));
  if (!f) throw new Error('chunk-entry-host-standalone not found in ' + assetsDir);
  return path.join(assetsDir, f);
}

function literalValue(node) {
  if (!node) return undefined;
  if (node.type === 'Literal' && typeof node.value === 'string') return node.value;
  if (node.type === 'TemplateLiteral' && node.expressions.length === 0) {
    return node.quasis.map((q) => q.value.cooked).join('');
  }
  return undefined;
}

function propKey(node) {
  if (node.computed) return undefined;
  return node.key.type === 'Identifier' ? node.key.name : literalValue(node.key);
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

function extract(code) {
  const ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module' });
  // 收集 X={...} 赋值（X 为短标识符），保留 AST 节点
  const assignNodes = new Map();
  walk(ast, (node) => {
    if (node.type === 'AssignmentExpression' && node.operator === '=' &&
        node.left.type === 'Identifier' && node.right.type === 'ObjectExpression') {
      if (/^[A-Za-z_$][\w$]{0,3}$/.test(node.left.name) && node.right.properties.length >= 2) {
        assignNodes.set(node.left.name, node.right);
      }
    }
  });
  // 递归求值对象节点；ident 引用已收集对象时递归展开；防循环
  function resolveObject(node, seen, stats) {
    const out = {};
    for (const prop of node.properties) {
      if (prop.type !== 'Property') continue;
      const key = propKey(prop);
      if (!key) continue;
      const v = prop.value;
      const lit = literalValue(v);
      if (lit !== undefined) { out[key] = lit; stats.strings++; continue; }
      if (v.type === 'Identifier' && assignNodes.has(v.name) && !seen.has(v.name)) {
        seen.add(v.name);
        out[key] = resolveObject(assignNodes.get(v.name), seen, stats);
        seen.delete(v.name);
        continue;
      }
      if (v.type === 'ObjectExpression') {
        out[key] = resolveObject(v, seen, stats);
        continue;
      }
      stats.skipped++;
    }
    return out;
  }
  // 顶层组装对象：含最多命名空间引用的对象。直接对每个大对象求值，
  // 然后合并所有“值为对象且含字符串”的顶层键。
  const stats = { strings: 0, skipped: 0 };
  let best = null, bestScore = 0;
  for (const [name, node] of assignNodes) {
    const objKeys = node.properties.filter((p) =>
      p.type === 'Property' && (p.value.type === 'ObjectExpression' ||
      (p.value.type === 'Identifier' && assignNodes.has(p.value.name)))).length;
    if (objKeys > bestScore) { bestScore = objKeys; best = [name, node]; }
  }
  const catalog = {};
  if (best) {
    const resolved = resolveObject(best[1], new Set([best[0]]), stats);
    for (const [k, v] of Object.entries(resolved)) {
      if (v && typeof v === 'object') catalog[k] = v;
    }
  }
  return { catalog, stats, totalVars: assignNodes.size };
}

function countStrings(node) {
  if (typeof node === 'string') return 1;
  if (node && typeof node === 'object') return Object.values(node).reduce((a, v) => a + countStrings(v), 0);
  return 0;
}

function main() {
  const assetsDir = process.argv[2] || 'C:/Users/tengd/AppData/Local/Programs/Devin/resources/app/out/vs/workbench/devin-webapp-host/assets';
  const file = findStandaloneChunk(assetsDir);
  console.error('parsing', file);
  const code = fs.readFileSync(file, 'utf8');
  const { catalog, stats, totalVars } = extract(code);
  const total = countStrings(catalog);
  console.error('namespaces:', Object.keys(catalog).length, 'total strings:', total, 'vars:', totalVars, 'skipped:', stats.skipped);
  fs.writeFileSync(process.argv[3] || 'translations/webapp-locale-en.json', JSON.stringify(catalog, null, 2));
}
main();
