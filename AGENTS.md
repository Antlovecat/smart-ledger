# 智能记账本 · 工程交接说明（给后续接手的 AI / 开发者）

这份文件是"换一台电脑也能接着干"的入口。看完这一页就能继续迭代，不需要重新摸索。

## 一、先弄清两套东西

| | 是什么 | 放在哪 |
| --- | --- | --- |
| 记账数据 | 用户的钱、账户、流水 | 各端本机 localStorage / 云端同步（私有云、坚果云、局域网） |
| 工程代码 | 桌面壳 + Android 壳 + 前端增强脚本 | GitHub `Antlovecat/smart-ledger` |

新电脑上"继续工作"，指的是拿工程代码；用户数据靠 App 内的同步功能走，不跟代码走。

## 二、目录结构

```
豆包记账/
├─ offline-desktop/        桌面端（Electron）
│  ├─ package.json         版本号在这里（version）
│  ├─ main.js / preload.js 主进程、预加载
│  └─ web/                 前端产物
│     ├─ index.html
│     └─ assets/           含可编辑的 ledger-pro-*.js 增强脚本
├─ android/                Android 壳（WebView）
│  └─ app/src/main/assets/www/   与 offline-desktop/web 同构的副本
├─ smart-ledger-open-source/     GitHub 仓库镜像（发布时从这里同步上传）
├─ release-assets/         待发布的 exe / apk / latest.json / notes
└─ tools/                  发布脚本（REST 上传，不依赖本地 git）
```

## 三、铁律：改一处必须同步两处

`offline-desktop/web/**` 和 `android/app/src/main/assets/www/**` 是**两份内容相同的副本**：

- 改 `assets/ledger-pro-*.js` 后必须 `Copy-Item` 到 android 那份，否则手机端不生效。
- 两份 `index.html` 只有缩进不同（桌面版 script 行无前导空格，安卓版有 2 个空格），改内容时注意别把缩进改坏。

## 四、版本号规则

- 桌面：`offline-desktop/package.json` → `version`
- 安卓：`android/app/build.gradle` → `versionCode` 每次 +1，`versionName` 与桌面一致

## 五、本地构建

```powershell
# 桌面安装包（NSIS）
cd D:\豆包记账\offline-desktop
npm run dist          # 输出 dist\智能记账本 Setup x.y.z.exe

# 安卓 APK
cd D:\豆包记账\android
$env:JAVA_HOME='D:\dev\jdk\jdk-17.0.2'
$env:ANDROID_HOME='D:\dev\android-sdk'
& 'D:\dev\gradle\gradle-8.7\bin\gradle.bat' assembleRelease --no-daemon
# 输出 app\build\outputs\apk\release\app-release.apk
```

依赖：Node.js 20+（当前环境 22.23.2）、JDK 17、Android SDK 34、Gradle 8.7。新机器路径不同的话，把上面两条环境变量换成自己的。

## 六、自测（改完别急着打包）

用 CDP 驱动真实 Electron 页面，避免"看起来对其实错"：

- 桌面 harness：`live-app.js`，1440×1000，调试端口 **9401**
- 手机 harness：`live-app-m.js`，390×844，调试端口 **9402**（读的是 `android/.../assets/www`，所以改完要先同步过去）

```powershell
Start-Process -FilePath 'D:\豆包记账\offline-desktop\node_modules\electron\dist\electron.exe' `
  -ArgumentList 'live-app.js' -WorkingDirectory 'C:\Users\<你>\AppData\Local\Temp'
node mcdp.js 9401 probe.js     # 参数是 js 文件路径，不是表达式
node shot.js 9401 out.png      # 截图
```

harness 闲置会挂（`/json/list` 返回空）→ `Stop-Process electron` 重启。

## 七、必须知道的三个坑

1. **不要删除或替换 React 管理的 DOM 节点**（包括改它的文字节点）。React 卸载时会 `removeChild` 失败，整页变"页面出错了"。只能：改 CSS、加 class、`display:none`、插入自己的新节点。
2. **asar 内部路径是反斜杠**（`\web\index.html`），校验打包内容时要先 `replace(/^[\\/]+/,'')`。
3. **安卓 assets 里的旧副本会覆盖逻辑**：曾出现三个文件在安卓目录遗留着带 `setInterval` 重建卡片的旧版本，桌面改了手机不生效，最后靠整份覆盖才发现。

## 八、数据层关键键名

`ledgerpro:sv-meta-v1`（储值卡元数据）、`ledgerpro:sv-order-v1`、`ledgerpro:sv-fold-v1`、`ledgerpro:bio-enabled`、`ledgerpro:undo-v1`、`ledgerpro:settings-order-v1`，主数据 `__miaoda___global____:__app_pac_all_data_v1`。

## 九、发版流程

1. 同步 `smart-ledger-open-source` 镜像（`desktop/` ≈ `offline-desktop`，`android/` ≈ `android`）。
2. 从镜像 robocopy 到临时目录（排除 `.git node_modules dist build .gradle`）打 `source.zip`。
3. 更新 `release-assets/latest.json` 与 `vX.Y.Z-notes.md`。
4. REST 上传 Release 资产（exe、apk、source.zip、latest.json、notes）。
5. `node tools/upload-source.js` 提交源码到仓库 main。

Token 只通过环境变量 `GITHUB_TOKEN` 传入，**不要写进任何文件或提交**。

> 本仓库不含原始 React/TypeScript 前端工程，前端是构建产物 + `ledger-pro-*.js` 增强脚本。也就是说：外壳、原生能力、界面增强都能改，但不能从零重编译那部分 React 源码。