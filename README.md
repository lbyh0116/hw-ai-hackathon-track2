# TRACE 回路
杭外首届校园 AI 黑客松 · 赛道二。Windows 优先的个人错题、知识地图与复习规划桌面应用。

## 运行

使用 Node.js 22.12 或更新版本、npm 和可下载 Electron 的网络环境。在项目目录执行：

```sh
npm ci
npm run desktop
```

前端热更新使用 `npm run dev`，打开终端给出的本机地址。桌面版与浏览器预览各自保存本地档案。Windows 目录包执行 `npm run pack:win`，再打开 `release/win-unpacked/TRACE.exe`。分发时保留整个 win-unpacked 文件夹。

## 本地体验

首次启动载入明确标注的演示档案。可从右上角档案按钮创建自己的空白数学档案。进入扫描工作台，粘贴、拖入或选择图片，按需裁剪，再录入题干、错因和方法。归档后在地图或双库查看。从复习路线选择到期问题或专项练习，中途离开后再进入可继续。三个节点含参数化变式，其余节点支持原题自评。

## 开发交接

桌面 OCR 对应 [Issue #3](https://github.com/lbyh0116/hw-ai-hackathon-track2/issues/3)。用户可逐张确认发送裁剪图，并编辑返回的草稿。安装、凭据配置和验证见[后端启动与验收](docs/backend-run.md)。

改地图看 src/SkillMap.tsx；按钮残影看 src/feedback.ts；数据契约看 src/domain.ts；图片校对入口看 src/Scan.tsx。Windows 程序从源码构建，桌面验收命令见下方。

已选 A：Electron、React、TypeScript、Motion、SVG、KaTeX；桌面档案保存于应用目录内的 SQLite 与图片文件，首次启动迁移已有 IndexedDB 档案。浏览器预览继续使用 IndexedDB。当前代码的手动录入与示例模式完全离线运行。

- [产品计划与比赛节奏](docs/product-plan.md)
- [后端接入与验收](docs/backend-handoff.md)
- [协作任务](https://github.com/lbyh0116/hw-ai-hackathon-track2/issues)

`npm test` 验证间隔复习规则、OCR 响应校验及 SQLite 迁移；`npm run test:desktop` 在临时档案执行 Electron 端到端测试，包括实际图片导入、裁剪、归档、双库回查、练习及重启回读。
