# Sol 后端接手说明

技术路线 A 已选定。先运行 npm ci，再运行 npm run desktop。前端独立工作，启动、导入、归档和复习都无需密钥。当前 Windows 目录包由 npm run pack:win 生成。首次安装需要下载匹配的 Electron 运行时。

## 接入点

- src/domain.ts 定义 Profile、Draft、Problem、ReviewEvent、Workspace 以及 AnalysisService、WorkspaceStore，是前后端对照的第一份文件。
- src/Scan.tsx 使用可选的 window.traceAnalysis.analyze(input, signal)。有服务时显示明确的发送按钮；没有服务时仍可本地裁剪、手动填写和归档。输入是用户确认发送的一张图片 data URL，以及当前课程包的合法节点。响应的 title、steps、reason、method 和 node 均为字符串，node 必须属于课程包。缺少过程或可靠证据时将不确定字段留空。
- 推荐在 renderer 侧实现 AnalysisService 适配器。preload 仅暴露 startAnalysis(requestId, payload) / cancelAnalysis(requestId) 等具体操作，由适配器把 AbortSignal 转为取消消息；不要把 AbortSignal 或整个 ipcRenderer 直接跨进程传输。主进程验证来源、图片类型、大小和节点。密钥使用 OS 凭据存储，保留现有 sandbox 与隔离设置。
- src/store.ts 是本地存储替换点，当前实现使用 IndexedDB。迁移到 SQLite 前先读取已有 v1 Workspace，完整导入后标记迁移成功，保留原图、档案 ID 和历史事件。active 对应正在使用的档案。复习草稿目前存于本地 localStorage，按档案 ID 隔离。
- src/catalog.ts 提供三个章节、十二个节点、演示档案和三个独立模板。所有样例均为原创。src/domain.ts 的 recordReview 是当前复习规则。用真实响应扩展多标签、证据坐标、模型来源和课程版本时请添加版本迁移，并保持手动录入可用。
- 目前已支持单题裁剪、校对和手动纠错，图片再次裁剪会清除已有的转写草稿。同一个档案按图像摘要拒绝重复归档。多块版面和逐行证据坐标依赖后端的结构化 OCR 响应，当前界面展示整张确认图。
- src/Review.tsx 处理路线、提示和恢复。模板题进行格式规范化后核对，其他节点可原题自评。知识卡按相同文本合并来源。大规模库的分页、备份迁移及丰富等价数学表达式的判分属于后续实现。

## 联调验收

1. 在新的本地档案导入一张原创数学题图，裁剪后显式发送。演示样题及手动模式保持可用。
2. 用正常响应、未知节点、模糊符号、无步骤、超时和取消六种情况验证校对界面。网络失败时图片和手工输入仍可使用。
3. 保存后重启，检查原图、错因和复习历史。在两个档案各导入一次相同图片，检查隔离；同档案重复导入应提示已存在。
4. 跑 npm test 和 npm run test:desktop。也可设置 TRACE_EXE 为已打包的 TRACE.exe 绝对路径，再执行 node tests/desktop-smoke.mjs，以验证交付物。测试使用独立临时档案目录。
5. 将真实 API 成功率、误判样例与恢复办法记录在 GitHub Issue #3。提交原创或脱敏夹具，避免把密钥、个人原图或参考视频加入仓库。
