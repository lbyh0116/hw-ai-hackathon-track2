# TRACE 后端启动与验收

使用 Node.js 22.12 或更新版本。安装依赖后即可打开桌面版。无凭据时仍可导入、裁剪、手录、归档和复习。

```sh
npm ci
npm run desktop
```

## 配置 DeepSeek

在 Windows 桌面版打开右上角「设置」，输入 DeepSeek API Key 并点「保存 Key」。同一页面可更换或清除本机 Key，保存后无需重启。分析仍由扫描工作台发起。

命令行也可配置。

请使用团队明确授权给 TRACE 的 DeepSeek API Key。关闭正在运行的 TRACE，再从项目根目录执行下面的命令。配置命令从临时环境变量读取密钥，用 Electron 的系统凭据保护写入应用数据目录，然后退出。Windows 使用 DPAPI，macOS 使用 Keychain，Linux 需要可用的系统密钥环。普通启动只读取已配置的凭据。

Windows PowerShell（开发版）：

```powershell
$traceKey = Read-Host "TRACE DeepSeek API Key" -AsSecureString
$env:TRACE_DEEPSEEK_API_KEY = [pscredential]::new("TRACE", $traceKey).GetNetworkCredential().Password
try {
  npx --no-install electron . --configure-deepseek
} finally {
  Remove-Item Env:TRACE_DEEPSEEK_API_KEY
  Remove-Variable traceKey
}
npm run desktop
```

Windows 目录包使用同一流程，将配置命令替换为 `Start-Process -Wait -FilePath .\release\win-unpacked\TRACE.exe -ArgumentList '--configure-deepseek'`，随后打开同一份 `TRACE.exe`。

macOS 或 Linux（Bash）：

```bash
read -r -s -p 'TRACE DeepSeek API Key: ' trace_key
printf '\n'
TRACE_DEEPSEEK_API_KEY="$trace_key" npx --no-install electron . --configure-deepseek
unset trace_key
npm run desktop
```

关闭 TRACE 后可用同一个程序和 `--clear-deepseek` 清除凭据。密钥输入仅用于配置命令。请勿将密钥放入命令行参数、前端配置或 Git。

## 本地档案

桌面首次打开时从当前应用数据目录里的 IndexedDB 读取 v1 档案。在同一事务中导入档案、题目与按原顺序保存的复习事件，再记录迁移完成。活跃档案、原有 ID、旧图片摘要和原图字节均会保留。失败后下次启动可重试。原 IndexedDB 记录保留作恢复副本，已迁移的后续修改写入 SQLite。

每个桌面应用数据目录包含 `workspace.sqlite` 和 `images/`。数据库按相对文件名引用图片，文件名由图片字节的 SHA-256 生成。备份时先关闭 TRACE，然后保留整个应用数据目录，复习草稿也在其中。浏览器预览仍使用自身的 IndexedDB。

## 分析流程

扫描工作台接受 32 MB 以内、桌面端可解码的图片，例如 JPG、PNG、WebP、BMP、GIF 和 AVIF。归档使用静态图片。应用裁剪时会自动缩小过大的选区，以满足分析接口的尺寸及体积限制。

在扫描工作台导入一张图，打开框选工具，默认选中整张图。可拖动边或角、移动选区或左右旋转 90°，然后应用选区，确认图中已去掉姓名等个人信息，再点「同意发送裁剪图给 DeepSeek 并分析」。每次发送或重试都需要点此按钮。可填写最多 500 字的备注，备注随当次裁剪图发送。校对稿支持行内与独立 LaTeX 公式，归档详情和复习也会渲染公式。按钮仅在桌面端可读取已配置凭据后出现。返回的题干、步骤、错因、方法和归档节点均可编辑。模糊字用「[辨不清]」表示，缺少可核实的错误时错因留空。题意清楚时仍可给出方法卡，局部模糊只影响依赖该处的判断。保存仍需点「确认归档」。

本阶段用 DeepSeek 的视觉模型 `deepseek-flash` 通过 Chat Completions 在一次请求中完成图像转写和草稿生成。接口文档见 [DeepSeek Vision](https://api-docs.deepseek.com/guides/vision/) 和 [Chat Completions](https://api-docs.deepseek.com/api/create-chat-completion/)。另一项 [DeepSeek OCR 工具 API](https://api-docs.deepseek.com/guides/ocr/) 提供原始文字和可选坐标。当前草稿合同只有五个字符串，界面以整张裁剪图供校对。

主进程 30 秒后中止等待，用户也可以取消。取消会中止本地连接和草稿更新，已接收的图像可能仍在服务端处理。网络失败或草稿不合约时可继续编辑原图对应的内容。

```sh
npm test
npm run build
npm run test:desktop
node tests/ocr-smoke.mjs
node tests/migration-smoke.mjs
```

OCR 回归使用六张[原创合成题图](../tests/fixtures/README.md)和注入的模拟传输。单测与 Electron 测试均无需 API Key。

## 错因证据和关联考点

分析完成后，若建议稿包含证据位置，点击「定位原图证据」检查；也可点「手动标记证据」拖框纠正。归类依据与至多两个关联考点可在归档前校对，错题详情提供原图和证据框。知识地图在关联考点下提供同一条记录，待巩固数字按主考点统计。手写原图上的真实定位精度以现场测试为准。
