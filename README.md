# devin-desktop-zh

Devin Desktop 简体中文界面补丁。非官方项目，与 Cognition 无关。

本项目基于 MIT 许可的 [`vvvvvvvvvashhh/devin-zh`](https://github.com/vvvvvvvvvashhh/devin-zh) 修改，保留了备份、原子提交、回滚和语言包合并机制，并适配 Devin Desktop **1.141.2** 当前的前端入口。

> 这是本地补丁：它会修改 Devin 安装目录里的前端文件和官方中文语言包。原文件会备份为旁边的 `.en-backup`，可以随时还原。

## 翻译原则

本项目有意保持保守：

- **少翻但翻准**：优先覆盖侧边栏、按钮、菜单、设置项、状态栏和高频提示。
- 不确定的长句保持英文，不用机器翻译硬凑。
- 聊天正文、用户输入、代码、Markdown、终端输出不翻译。
- 产品名和术语统一，见 [translations/TERMINOLOGY.md](translations/TERMINOLOGY.md)。
- 未翻译的界面条目会回退为英文，这是预期行为。

## 安装

1. 安装官方中文语言包 `MS-CEINTL.vscode-language-pack-zh-hans`，并把显示语言设为 `zh-cn`。
2. 从 [Releases](https://github.com/thetengda/devin-desktop-zh/releases) 下载 `devin-desktop-zh-0.6.0.vsix`，然后在命令面板执行 **Extensions: Install from VSIX...** 安装。
3. 补丁打完后，**完全退出 Devin 再重新打开**。只关闭窗口、只刷新窗口或让主进程留在后台都不算完全退出；旧主进程会继续使用内存中的旧校验和，可能误报“安装已损坏”。

需要对 Devin 安装目录和官方中文语言包有写权限。扩展只修改当前 Devin 的安装、语言包和用户数据目录，不会去修改其他编辑器。

## 工作原理

当前版本启用两层：

| 层 | 作用 |
|---|---|
| DOM 显示层 | 补丁 `out/vs/sessions/sessions.desktop.main.js` 和 `out/vs/workbench/workbench.desktop.main.js`；翻译按钮、菜单、标签、标题和提示属性；支持 open shadow root |
| 语言包层 | 把人工维护的 Devin 界面译文合并进官方中文语言包；没有人工译文的条目保持英文 |

Devin 1.141.2 已没有旧版 `windsurf-chat-client/index.js` 和可注入的 i18next 初始化结构，因此本版本**不再注入 i18next 目录**。还原流程仍能识别并移除旧版补丁留下的标记。

显示层边界：

- 相邻纯文本节点可以合并成整句翻译。
- 不会跨链接、代码、加粗等语义元素合并或清空内容。
- 聊天、Markdown、代码、终端和输入区域会被跳过；被误改的内容移入这些区域时会恢复原文。
- Devin 更新导致 bundle 结构变化后，需要重新适配。

修改文件时，目标文件、备份、状态、语言包和校验和会先在临时目录准备好，再一起提交。中途失败会回滚。`product.json` 只重算实际修改过的 bundle 校验和，不要用旧 `product.json` 覆盖新版 Devin。

## 命令

| 命令 | 作用 |
|---|---|
| Devin 汉化: 应用汉化 | 手动应用最新补丁，并取消暂停 |
| Devin 汉化: 还原原版 | 核对备份后恢复英文，并暂停自动汉化 |
| Devin 汉化: 打开翻译词典 | 查看当前 DOM 显示层词典 |

## 恢复英文

执行 **Devin 汉化: 还原原版**，然后完全退出并重新打开 Devin。

只卸载或禁用扩展不会撤销已经写入磁盘的补丁。不想继续使用时应先还原，再卸载。提示“备份/状态不匹配”时，不要用来历不明的备份硬覆盖；请重新安装对应版本的 Devin 或官方中文语言包后再操作。

## 自定义词条

| 设置 | 说明 |
|---|---|
| `devinZh.customTranslations` | 自定义词条，格式为 `{"英文原文": "中文"}` |
| `devinZh.exclude` | 保持英文的原文列表；与自定义词条冲突时优先 |
| `devinZh.autoApply` | 设为 `false` 后，扩展和启动器不自动打补丁；手动应用不受影响 |

- 原文中的 `{0}`、`{{name}}` 等占位符必须保留，两种写法会自动对应。
- 设置针对整个 Devin 安装，不区分工作区。修改后手动应用一次，再完全重启。
- 规则和暂停状态保存在用户数据目录的 `devin-zh.json`。

## 启动器（可选）

VSIX 带有 `devin-zh.cmd`、`tools/launch.js` 和命令行补丁工具。启动器需要另装 **Node.js 22+**；只使用扩展本体不需要。

在扩展安装目录或源码仓库根目录运行 `devin-zh.cmd`：

- Devin 未运行：先打补丁，再启动 Devin。
- Devin 已运行：只打开窗口，不在运行中改文件。
- 无法判断状态或补丁失败：直接报错，不伪装成功。

多份安装或便携版可手动指定路径：

```cmd
set APP=D:\Apps\Devin\resources\app
set DATA=D:\DevinProfile
set EXT=D:\DevinExtensions

node tools/launch.js --app-dir "%APP%" --user-data-dir "%DATA%" --extensions-dir "%EXT%"
node tools/patch-devin.js --app-dir "%APP%" --user-data-dir "%DATA%" --extensions-dir "%EXT%"
node tools/patch-devin.js --restore --app-dir "%APP%" --user-data-dir "%DATA%" --extensions-dir "%EXT%"
```

也可以使用环境变量 `DEVIN_APP_DIR`、`DEVIN_USER_DATA_DIR`、`DEVIN_EXTENSIONS_DIR`。

## 开发与测试

```cmd
npm ci
npm test
npm run pack
```

- 运行时唯一依赖是 `acorn`。
- DOM 回归测试使用本机 Chrome 或 Edge，可用 `CHROME_PATH` 指定浏览器。
- `npm test` 覆盖当前 bundle 目标、术语质量、语言包合并、回滚、校验和、DOM 边界和 open shadow root。
- 打包使用 `npm run pack`；不要用 `vsce package --no-dependencies`，否则运行时依赖不会进 VSIX。

### 修改译文

优先编辑：

- `translations/built-in.json`：高频核心界面词
- `translations/workbench-zh.json`：设置面板和扩展描述
- `translations/corrections.json`：人工校正条目
- `tools/build-dom-dict.js` 中的 `seeds`：未进入 catalog 的界面字面量
- `translations/TERMINOLOGY.md`：术语约定

然后运行：

```cmd
npm run build:dict
npm test
```

机器翻译缓存默认**不参与**构建。只有在本地实验时才设置：

```cmd
set DEVIN_ZH_INCLUDE_MACHINE=1
```

长句只有加入 `translations/reviewed-dom.json` 后才允许进入 DOM 词典。

### 从目标版本完整重建

英文原文属于 Devin 版权内容，不提交到仓库。需要在安装了目标版本 Devin 的机器上重新抽取：

```cmd
node tools/extract.js
node tools/build-pack.js
npm test
```

完整重建仍应遵守“人工译文优先，机器翻译默认不启用”的原则。

## 已验证与限制

已验证：

- Devin Desktop 1.141.2 使用 `vs/sessions/sessions.desktop.main.js` 与 `vs/workbench/workbench.desktop.main.js` 两个入口。
- 自动测试覆盖补丁提交/回滚、校验和、语言包合并、备份还原、术语质量和 shadow DOM。
- 本地从 Devin 1.141.2 抽取 NLS 后，语言包层当前包含 1521 条人工维护译文；其余条目保持英文。

限制：

- 远端 `app.devin.ai` 页面不在本地补丁范围内。
- 第一批高优先级区域已覆盖：会话列表、Automations、自定义/技能/MCP/插件列表和桌面菜单；尚未覆盖所有设置说明和低频对话框，不确定的长句会有意保留英文。
- macOS、Linux、远程 SSH/WSL/容器尚未验证。
- 修改安装文件可能不符合 Devin 的使用条款，使用前请自行确认。

## 许可

MIT。上游原始版权见 [LICENSE](LICENSE)。本仓库的修改和译文同样在 MIT 下发布。

词典里的英文原文版权归原权利人，仅作翻译对照。Devin 是 Cognition 的商标。
