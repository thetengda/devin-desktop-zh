// 第一批人工补充覆盖的回归测试：锁住高优先级界面区域的代表性译文。
const assert = require('assert');
const dict = require('./dictionary').loadDictionary();

const expected = {
  // 会话列表
  'Add to Group': '添加到分组',
  'Allow once': '仅允许一次',
  'Chats': '聊天',
  'Fix CI': '修复 CI',
  'Fix failing CI checks': '修复失败的 CI 检查',
  'Input needed': '需要输入',
  'Comparison · Review ready': '对比 · 审查已就绪',
  'Create Group': '创建分组',
  'Delete Group': '删除分组',
  'External': '外部',
  'Mark All as Read': '全部标记为已读',
  'New Group': '新建分组',
  'No chats': '暂无聊天',
  'No session': '暂无会话',
  'Older': '更早',
  'Voice response ready': '语音回复已就绪',
  'No workspace': '无工作区',
  'Remove from Group': '从分组中移除',
  'Retry Judge': '重试评判',
  'now': '现在',
  'Show {0} more sessions': '显示另外 {0} 个会话',
  'Unknown': '未知',
  'Untitled Chat': '未命名聊天',

  // Automations
  'Actions for {0}': '“{0}”的操作',
  'Automation Blueprint': '自动化蓝图',
  'Built-in Templates': '内置模板',
  'Create Automation': '创建自动化任务',
  'Delete automation "{0}"?': '删除自动化任务“{0}”吗？',
  'Drop to import automation': '拖放到此处以导入自动化任务',
  'Export Automation': '导出自动化任务',
  'Import Automation': '导入自动化任务',
  'Loading automations...': '正在加载自动化任务…',
  'Mark all as read': '全部标记为已读',
  'Mark as Read': '标记为已读',
  'Mark as Unread': '标记为未读',
  'New Automation': '新建自动化任务',
  'No automations yet': '暂无自动化任务',
  'Run now': '立即运行',
  'Daily at {0}': '每天 {0}',
  'Hourly': '每小时',
  '{0} at {1}': '{0} {1}',

  // Customizations / MCP / Plugins
  'Browse Skills': '浏览技能',
  'Built-in': '内置',
  'Copy Full Path': '复制完整路径',
  'Copy Relative Path': '复制相对路径',
  'Generate with AI': '使用 AI 生成',
  'Hook': '钩子',
  'Hooks': '钩子',
  'New Hook': '新建钩子',
  'No agents yet': '暂无智能体',
  'No skills yet': '暂无技能',
  'Add Server': '添加服务器',
  'Start Server': '启动服务器',
  'Stop Server': '停止服务器',
  'Authentication required': '需要身份验证',
  'Browse MCPs': '浏览 MCP',
  'MCP Servers': 'MCP 服务器',
  'Sign In': '登录',
  'Browse Plugins': '浏览插件',
  'Create Plugin': '创建插件',
  'Installed': '已安装',
  'Plugins': '插件',
  'Recommended': '推荐',
  'Remote': '远程',

  // 桌面菜单（保留 && 助记符语法）
  '&&File': '文件(&&F)',
  '&&Edit': '编辑(&&E)',
  '&&View': '查看(&&V)',
  '&&Go': '转到(&&G)',
  '&&Help': '帮助(&&H)',
  '&&Command Palette': '命令面板(&&C)',
  '&&Open File...': '打开文件(&&O)...',
  'Devin &&Settings': 'Devin 设置(&&S)',
  'New &&Session': '新建会话(&&S)',
  'Search &&Sessions': '搜索会话(&&S)',
  'Toggle &&Terminal': '切换终端(&&T)',
};

for (const [en, zh] of Object.entries(expected)) {
  assert.strictEqual(dict[en], zh, `缺少第一批覆盖译文：${en}`);
}
console.log('first-batch coverage tests passed:', Object.keys(expected).length);
