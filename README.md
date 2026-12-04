# TRACE 回路
杭外首届校园 AI 黑客松 · 赛道二。Windows 优先的个人错题、知识地图与复习规划桌面应用。

## 运行

使用 Node.js 22.12 或更新版本、npm 和可下载 Electron 的网络环境。在项目目录执行：

```sh
npm ci
npm run desktop
```

前端热更新使用 `npm run dev`，打开终端给出的本机地址。桌面版与浏览器预览各自保存本地档案。Windows 目录包执行 `npm run pack:win`，再打开 `release/win-unpacked/TRACE.exe`。分发目录包时保留整个 win-unpacked 文件夹。运行 `npm run dist:win` 生成带 TRACE 图标的 Windows x64 安装程序，位于 `release/windows/TRACE-Setup-0.1.0-x64.exe`。

## 本地体验

首次启动载入明确标注的演示档案。可从右上角档案按钮创建自己的空白数学档案。进入扫描工作台，粘贴、拖入或选择图片，按需裁剪，再录入题干、错因和方法。归档后在地图或双库查看。错题详情可编辑文字与归档节点，并保留原图和复习记录。从复习路线选择到期问题或专项练习，中途离开后再进入可继续。31 个节点含可自动判分的参数化变式，覆盖 16 个章节。复习途中可以查找同类题，选择本地原创题库、变式或重做原题。题库含 12 道核对过的原创题，开放题提供参考解法供自评。

## 开发交接

知识地图覆盖高中数学必修与选择性必修的高考复习范围，现有 16 章、133 个知识点。可按章浏览，或在地图上搜索全部节点。扫描工作台和 DeepSeek 草稿使用同一份课程分类 `desktop/course-nodes.json`。跨章题归入决定解法的主考点。信息不足的题可先保存到错题库的待归类记录。课程分类参照[普通高中数学课程标准日常修订版](https://www.scmlzx.net/uploadfile/2025/1110/%EF%BC%883%EF%BC%89%E6%99%AE%E9%80%9A%E9%AB%98%E4%B8%AD%E6%95%B0%E5%AD%A6%E8%AF%BE%E7%A8%8B%E6%A0%87%E5%87%86%E6%97%A5%E5%B8%B8%E4%BF%AE%E8%AE%A2%E7%89%88%EF%BC%882017%E5%B9%B4%E7%89%882025%E5%B9%B4%E4%BF%AE%E8%AE%A2%EF%BC%89.pdf)。

桌面 OCR 对应 [Issue #3](https://github.com/lbyh0116/hw-ai-hackathon-track2/issues/3)。用户可逐张确认发送裁剪图，并编辑返回的草稿。安装、凭据配置和验证见[后端启动与验收](docs/backend-run.md)。

改地图看 src/SkillMap.tsx；按钮残影看 src/feedback.ts；数据契约看 src/domain.ts；图片校对入口看 src/Scan.tsx。Windows 程序从源码构建，桌面验收命令见下方。

已选 A：Electron、React、TypeScript、Motion、SVG、KaTeX；桌面档案保存于应用目录内的 SQLite 与图片文件，首次启动迁移已有 IndexedDB 档案。浏览器预览继续使用 IndexedDB。当前代码的手动录入与示例模式完全离线运行。

- [产品计划与比赛节奏](docs/product-plan.md)
- [后端接入与验收](docs/backend-handoff.md)
- [协作任务](https://github.com/lbyh0116/hw-ai-hackathon-track2/issues)

`npm test` 验证间隔复习规则、OCR 响应校验及 SQLite 迁移；`npm run test:desktop` 在临时档案执行 Electron 端到端测试，包括实际图片导入、裁剪、归档、双库回查、练习及重启回读。

## 学习规划与备份

复习路线按到期、常见错因和已配置的先修关系推荐。可选 3、6、12、21 或 30 分钟，按每题约 3 分钟限制题量。知识地图可展开章节总览；从错题详情删除记录前需确认。

从设置可导出 JSON 学习档案备份，包含原图与复习历史。导入创建独立档案副本。API Key 和未提交的复习草稿保存在各自的本机设置中。

## 开发路线图

[当前进度、待办与验收条件](docs/roadmap.md)

课程包在右上角「学习档案 → 管理课程包」配置。基础和进阶课包调整地图的默认章节范围；课包外错题仍可在错题库回查。自定义章节可以组合现有考点。地图节点详情提供有配置的跨章先修连线，点击任一端可跳转。个人知识库支持编写通用方法和合并知识卡，来源会随错题归类更新。课程包与知识卡随档案 JSON 一起备份。
