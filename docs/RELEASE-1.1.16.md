# 智能记账本 1.1.16

## 桌面端

- 新增 GitHub Releases 在线更新：启动后自动检查 `latest.json`，发现新版本自动下载并校验 SHA-256，点击“立即更新”静默安装并重启。
- `github.com` 直连不稳定时自动回退到 `ghfast.top`、`gh-proxy.com` 镜像下载；安装包仍用 SHA-256 校验。
- 保留本地 `updates` 目录更新通道，离线环境仍可手动投放安装包与 `latest.json`。
- 版本号升级到 1.1.16。

## 发布资产

- `SmartLedger-1.1.16-update.exe`：Windows 安装包（含在线更新）
- `SmartLedger-1.1.16-android.apk`：Android 安装包
- `latest.json`：在线更新清单
- `SmartLedger-1.1.16-source.zip`：精选源码包

## 账户页修复（承接 1.1.13）

- 修复单账户现金分组折叠后整组消失、无法展开的问题；折叠后显示“现金账户已折叠 · N 个账户”摘要条。
- 顶部总资产、总负债、净资产，以及分组小计，在开启金额隐藏时统一显示 `****`。
- 桌面端与安卓端 `ledger-pro-account-eye.js` 已同步。

## 开源

- 新增完整可运行源码包、构建脚本、MIT License、第三方组件说明。
- 安卓签名改为读取本地 `keystore.properties`，仓库不包含 keystore 或密码。
- Vosk 中文语音模型不再提交到仓库，首次构建安卓端时通过脚本下载。
