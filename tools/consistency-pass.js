// v1.0.0 收尾一致性修正：统一称谓与关键术语。
const fs = require('fs');
const corr = JSON.parse(fs.readFileSync('translations/corrections.json', 'utf8'));
const stats = { nin: 0, zhenduan: 0, fenliu: 0, xiangyingqi: 0 };
const examples = [];
for (const [en, zh0] of Object.entries(corr)) {
  let zh = zh0;
  // 1. 您 -> 你（中文软件主流称谓，绝大多数译文已用「你」）
  if (zh.includes('您')) { zh = zh.replace(/您/g, '你'); stats.nin++; }
  // 2. triage 译法统一：分诊（医疗误用）-> 分拣；分流 -> 分类处理语义按语境，此处统一为 分类
  if (zh.includes('分诊')) { zh = zh.replace(/分诊/g, '分拣'); stats.zhenduan++; }
  // 3. responder 统一为 响应人（round5 已确立）
  if (zh.includes('响应器')) { zh = zh.replace(/响应器/g, '响应人'); stats.xiangyingqi++; }
  if (zh.includes('响应者')) { zh = zh.replace(/响应者/g, '响应人'); stats.xiangyingqi++; }
  if (zh !== zh0) { corr[en] = zh; if (examples.length < 10) examples.push(zh0.slice(0, 40) + ' => ' + zh.slice(0, 40)); }
}
fs.writeFileSync('translations/corrections.json', JSON.stringify(corr, null, 2) + '\n');
console.log('consistency pass:', JSON.stringify(stats));
console.log(examples.join('\n'));
