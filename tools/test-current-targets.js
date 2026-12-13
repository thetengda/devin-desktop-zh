// Devin 1.141.2 适配回归测试：目标 bundle 与 shadow DOM 支持。
const assert = require('assert');
const df = require('../lib/devin-files');
const { zhRuntime } = require('../lib/dom-runtime');

assert.deepStrictEqual(df.TARGETS, [
  'vs/sessions/sessions.desktop.main.js',
  'vs/workbench/workbench.desktop.main.js',
], 'Devin 1.141.2 应补丁当前两个入口 bundle，而不是旧版 windsurf-chat-client');
assert(!df.TARGETS.some(x => x.includes('windsurf-chat-client')), '旧版 windsurf-chat-client 目标必须移除');

const src = zhRuntime.toString();
assert(src.includes('shadowRoot'), 'DOM runtime 必须识别 shadowRoot');
assert(src.includes('observeRoot') || src.includes('observeShadow'), 'DOM runtime 必须观察 shadow root 内部变化');

console.log('current target tests passed');
