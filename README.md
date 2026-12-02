# 智能记账本

一个**离线优先**的个人记账应用：Windows 桌面端为主，Android 端配合使用。数据默认保存在本机，不依赖云端账号；语音、OCR、行情等联网能力可以自行配置或关闭。

![数据看板](docs/screenshot-accounts.png)

## 功能

| 页面 | 能力 |
| --- | --- |
| 数据看板 | 净资产/负债/收支汇总、卡片拖拽布局、收支日历补账、信用卡还款提醒、近 6 个月趋势 |
| 账单识别 | 账单截图 OCR、微信/支付宝 CSV、Excel 导入；可接入自备 OCR 接口 |
| 语音记账 | Windows 本机语音识别；Android 端内置 Vosk 离线中文模型；也可配置自建 STT 接口 |
| 流水账 | 多条件筛选、导入查重、CSV/Excel 导出、周期记账、逐笔余额倒推 |
| 预算 | 单月总预算、分类预算、进度与超支预警 |
| 人情往来 | 送礼/收礼/净额、人员 TOP、事由分布、趋势 |
| 账户管理 | 卡片/列表双模式、分组折叠、拖拽排序、金额隐藏、自定义图标、转账与信用卡还款 |
| 投资管理 | 股票、基金、存单、贵金属、期货；腾讯行情刷新；收益曲线与卡片布局 |
| 设置 | 登录密码、分类自定义、备份/快照、操作日志、换肤、清空数据 |

![自动更新提示](docs/screenshot-update.png)

## 下载

在仓库的 **Releases** 页面下载：

- `SmartLedger-x.y.z.exe`：Windows 10/11 x64 安装包；当前 1.1.16 资产名为 `SmartLedger-1.1.16-update.exe`
- `SmartLedger-x.y.z-android.apk`：Android 8.0+ 安装包
- `latest.json`：桌面端自动更新清单
- `SmartLedger-x.y.z-source.zip`：精选源码包（仓库页面也会自动提供完整源码压缩包）

> Windows 安装包暂未做代码签名，SmartScreen 可能提示“未知发布者”。请核对 Release 页面的 SHA-256 后再运行。

## 源码说明

本仓库是一个可以直接运行和继续维护的工程，但需要说明边界：

- `desktop/`：Electron 主进程、预加载脚本、局域网同步、本机语音/OCR、自动更新、构建配置。
- `desktop/web/`：前端**构建产物**（压缩后的 JS/CSS）以及可继续编辑的增强脚本（`ledger-pro-*.js`）。
- `android/`：Android WebView 壳、原生桥接、语音/OCR、离线 Vosk 模型接入与 Gradle 工程。
- **原始 React/TypeScript 前端工程不在本仓库内**。因此可以修改桌面外壳、原生能力和增强脚本，但不能仅凭本仓库从零重新编译那部分 React 源码。欢迎在 Issue 中讨论后续拆分。

## 本地运行

### Windows 桌面端

需要 Node.js 20+。

```powershell
cd desktop
npm install
npm start
```

构建安装包：

```powershell
cd desktop
npm run dist
```

输出在 `desktop/dist/`。

### Android

需要 JDK 17、Android SDK 34、Gradle 8.7。

```powershell
# 首次构建前下载约 60 MB 的 Vosk 中文模型
powershell -ExecutionPolicy Bypass -File scripts/fetch-vosk-model.ps1

cd android
gradle assembleRelease
```

没有 `android/keystore.properties` 时会使用 debug 签名，方便直接安装测试；正式发布请参考 `android/keystore.properties.example` 配置自己的 keystore，且**不要提交密钥**。

## GitHub 在线更新

桌面端已经支持从 GitHub Releases 检查并下载更新：

1. 每个版本创建一个以 `v版本号` 命名的 Release，例如 `v1.1.16`。
2. Release 上传三个资产：
   - `SmartLedger-1.1.16.exe`（用英文文件名，避免部分终端/代理对中文资产名处理异常）
   - `latest.json`
   - 可选：Android APK
3. `latest.json` 示例：

```json
{
  "version": "1.1.16",
  "file": "SmartLedger-1.1.16.exe",
  "sha256": "安装包的 sha256",
  "notes": "更新说明",
  "url": "https://github.com/Antlovecat/smart-ledger/releases/download/v1.1.16/SmartLedger-1.1.16.exe"
}
```

4. `desktop/update-feed.json` 指向：

```json
{
  "url": "https://github.com/Antlovecat/smart-ledger/releases/latest/download/latest.json"
}
```

- 如果 `github.com` 直连不稳定，更新器会自动尝试 `ghfast.top`、`gh-proxy.com` 镜像前缀；安装包仍会用 `latest.json` 的 SHA-256 校验，镜像无法篡改文件内容。

软件启动约 1.2 秒后检查；发现更高版本会在左下角提示“发现新版本”，点“立即更新”会下载、校验 SHA-256、静默安装并重启。点“稍后”只在本次运行中隐藏。每 30 分钟和窗口重新可见时会复查。

生成清单和安装包：

```powershell
# 先构建 desktop/dist/*.exe
powershell -ExecutionPolicy Bypass -File scripts/publish-update.ps1 `
  -Installer "desktop\dist\智能记账本 Setup 1.1.16.exe" `
  -Version "1.1.16" `
  -Repo "Antlovecat/smart-ledger" `
  -Notes "账户折叠与金额隐藏修复"
```

> Android 受系统限制不能静默安装。可以在应用内下载 APK 后拉起系统安装确认，但无法像 Windows 一样自动替换。

## 发布到 GitHub

仓库内置了不依赖本地 `git` 的发布脚本，使用 GitHub REST API 创建仓库、提交源码、创建 Release 并上传资产。

```powershell
$env:GITHUB_TOKEN = 'github_pat_你的令牌'
powershell -ExecutionPolicy Bypass -File scripts/publish-github.ps1 `
  -Token $env:GITHUB_TOKEN `
  -RepoName smart-ledger `
  -Visibility public
```

Token 至少需要 `repo`（经典）或 `Contents: Read and write`（细粒度）。脚本不会把 Token 写进仓库。

如果要在 GitHub Actions 里自动构建 Windows 安装包，可把 `docs/github-actions-build-windows.yml` 复制到 `.github/workflows/build-windows.yml` 并提交。GitHub 对提交 workflow 文件要求额外的 `workflow` 权限。

## 数据与隐私

- 流水、账户、预算、投资等数据默认保存在本机浏览器存储中，不上传。
- AI 接口地址和密钥只保存在本机；留空则使用本机能力或不可用。
- 局域网同步只在你主动开启时监听局域网端口，并用 6 位同步码做简单校验，适合家庭网络，不建议暴露到公网。
- 投资行情会请求腾讯行情接口；除此之外没有内置云端账号体系。
- 仓库和 Release 中不包含任何真实账目、个人截图、API Key 或签名密钥。

## 第三方组件与许可

本项目代码采用 [MIT License](LICENSE)。

打包产物包含 Electron、React、Radix UI、xlsx、qrcode-generator、Vosk、ML Kit 等第三方组件，它们各自遵循原有许可证。完整列表与来源见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)。

## 参与贡献

欢迎提交 Issue 和 Pull Request。提交前请确认：

- 不要提交个人账目、截图、API Key、keystore 或签名密码。
- 涉及前端构建产物的改动，请说明修改的增强脚本和验证步骤。
- Windows 与 Android 两端共享的补丁，请同步修改并分别验证。


