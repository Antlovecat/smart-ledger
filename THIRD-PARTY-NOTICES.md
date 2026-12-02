# 第三方组件与许可说明

本项目自身代码采用 MIT License。打包产物还包含以下第三方组件，它们分别遵循各自的许可证；本文件不改变这些许可证。

| 组件 | 用途 | 许可证 | 来源 |
| --- | --- | --- | --- |
| Electron | 桌面端运行时 | MIT | https://github.com/electron/electron |
| electron-builder | 桌面端打包 | MIT | https://github.com/electron-userland/electron-builder |
| React / React DOM | 前端界面 | MIT | https://github.com/facebook/react |
| Radix UI | 前端组件 | MIT | https://github.com/radix-ui/primitives |
| SheetJS (xlsx) | Excel/CSV 导入导出 | Apache-2.0 | https://github.com/SheetJS/sheetjs |
| qrcode-generator | 局域网同步二维码 | MIT | https://github.com/kazuhikoarase/qrcode-generator |
| core-js | 浏览器兼容 polyfill | MIT | https://github.com/zloirock/core-js |
| Vosk / vosk-android | 安卓离线语音识别 | Apache-2.0 | https://github.com/alphacep/vosk-api |
| Vosk 中文小模型 | 安卓离线语音模型 | Apache-2.0 | https://alphacephei.com/vosk/models |
| Google ML Kit 中文文字识别 | 安卓票据 OCR | Apache-2.0 / Google 服务条款 | https://developers.google.com/ml-kit |
| JNA | 安卓原生库桥接 | Apache-2.0 | https://github.com/java-native-access/jna |

## 说明

- 仓库不包含 Vosk 模型文件，运行 `scripts/fetch-vosk-model.ps1` 时从上游下载。
- 前端 `desktop/web/assets` 中包含上述组件的构建产物，相关版权与许可证归各自作者所有。
- 如果你再分发安装包，请保留本文件以及各依赖附带的 LICENSE/NOTICE 文件。
- 本项目未对第三方组件进行重新授权；MIT License 仅覆盖本项目作者编写的代码。
