# TRACE 后端启动与验收

使用 Node.js 22.12 或更新版本。安装依赖后即可打开桌面版。无凭据时仍可导入、裁剪、手录、归档和复习。

```sh
npm ci
npm run desktop
```

## 配置 DeepSeek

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

## 分析流程

在扫描工作台导入一张图，框选并应用裁剪，确认图中已去掉姓名等个人信息，再点「同意发送裁剪图给 DeepSeek 并分析」。每次发送或重试都需要点此按钮。按钮仅在桌面端可读取已配置凭据后出现。返回的题干、步骤、错因、方法和归档节点均可编辑。模糊字用「[辨不清]」表示，缺少清楚的书写过程时错因和方法留空。保存仍需点「确认归档」。

本阶段用 DeepSeek 的视觉模型 `deepseek-flash` 通过 Chat Completions 在一次请求中完成图像转写和草稿生成。接口文档见 [DeepSeek Vision](https://api-docs.deepseek.com/guides/vision/) 和 [Chat Completions](https://api-docs.deepseek.com/api/create-chat-completion/)。另一项 [DeepSeek OCR 工具 API](https://api-docs.deepseek.com/guides/ocr/) 提供原始文字和可选坐标。当前草稿合同只有五个字符串，界面以整张裁剪图供校对。

主进程 30 秒后中止等待，用户也可以取消。取消会中止本地连接和草稿更新，已接收的图像可能仍在服务端处理。网络失败或草稿不合约时可继续编辑原图对应的内容。

```sh
npm test
npm run build
npm run test:desktop
node tests/ocr-smoke.mjs
```

OCR 回归使用自制数学题夹具和注入的模拟传输。单测与 Electron 测试均无需 API Key。
