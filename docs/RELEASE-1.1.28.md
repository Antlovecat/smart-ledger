# 1.1.28 更新说明

## 修复：点「立即更新」后一直不重启、版本仍然是旧的

### 现象
提示发现新版本，点「立即更新」后界面显示“正在安装，软件将自动重启…”，随后软件关闭，但始终没有重新启动；再次打开仍是原版本。`%TEMP%` 下也找不到安装日志 `smart-ledger-update.log`。

### 根因
旧版更新逻辑直接拉起更新脚本：

```js
spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-File', script], {
  detached: true, stdio: 'ignore', windowsHide: true
});
```

`detached: true` 搭配 `stdio: 'ignore'` 时，Windows 会以 DETACHED_PROCESS 方式创建进程。Windows PowerShell 在没有控制台的情况下启动后立即退出，脚本第一行都没执行——所以没有日志、没有安装、也没有重启，界面上就一直停在“正在安装”。

实测对照（同一台机器、同一个脚本）：

| 启动方式 | 脚本是否执行 |
| --- | --- |
| `spawn('powershell.exe', …, {detached:true, stdio:'ignore'})` | 否 |
| `cmd /c start "" powershell.exe …`（detached） | 是 |
| 非 detached + 管道 | 是 |

### 修复
改为通过 cmd 的 `start` 拉起一个独立控制台的 PowerShell，父进程退出后脚本继续执行：

```js
const inner = 'start "" /min powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + scriptPath + '"';
spawn(process.env.ComSpec || 'cmd.exe', ['/c', inner], {
  detached: true, stdio: 'ignore', windowsHide: true, windowsVerbatimArguments: true
});
```

同时把安装脚本里的 `$args` 改名为 `$inst`（避免与 PowerShell 自动变量冲突），并在安装前后补充日志。

### 验证
用真实生成的安装脚本走完整流程（伪造一个占用中的进程作为“旧版本”）：

```
update start pid=4012 installer=...\SmartLedger-1.1.27.exe
old process exited
run installer ... /S /D=...\sl-e2e2
installer exit=0
restart target=...\sl-e2e2\智能记账本.exe
update script done
```

安装目录内版本号已变为 1.1.27.0，进程自动拉起。打包后的 `app.asar` 内也确认包含新逻辑。

### 注意
由于旧版本自身的更新逻辑有问题，**1.1.28 需要手动下载安装一次**；从 1.1.28 起自动更新可正常完成。
