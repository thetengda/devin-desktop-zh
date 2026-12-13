// 通用选批工具：node tools/select-round.js <restFile> <tmpDir> <count>
// 从 restFile 取前 count 条，写 100 条一批的 input 文件到 tmpDir，剩余写回 restFile。
const fs = require('fs');
const [restFile, tmpDir, countArg] = process.argv.slice(2);
const count = parseInt(countArg || '2100', 10);
const rest = JSON.parse(fs.readFileSync(restFile, 'utf8'));
const sel = rest.slice(0, count);
console.error('selected:', sel.length, 'len range:', sel[0].text.length, '-', sel[sel.length - 1].text.length);
console.error('head:', sel.slice(0, 4).map((x) => x.text).join(' | '));
console.error('tail:', sel.slice(-4).map((x) => x.text).join(' | '));
fs.mkdirSync(tmpDir, { recursive: true });
const BATCH = 100;
let n = 0;
for (let i = 0; i < sel.length; i += BATCH) {
  const obj = {};
  for (const b of sel.slice(i, i + BATCH)) obj[b.path] = b.text;
  fs.writeFileSync(tmpDir + '/batch-' + String(++n).padStart(2, '0') + '.input.json', JSON.stringify(obj, null, 2));
}
console.error('batches:', n);
fs.writeFileSync(restFile, JSON.stringify(rest.slice(count), null, 2));
console.error('rest remaining:', rest.length - sel.length);
