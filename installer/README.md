# Fidel desktop packaging (Phase 5)

Two ways for Windows users, both free, neither needs admin rights:

## 1. Portable zip (recommended first release)
Users unzip and double-click **START-FIDEL.bat**. Node.js is bundled in
`runtime\`, so nothing is installed. Works from a USB stick too — copy the
whole extracted folder.

Build it on Windows (downloads portable Node LTS, a few minutes on slow
internet; the script prints BUILD FAILED and stops if anything goes wrong):

```powershell
powershell -ExecutionPolicy Bypass -File installer\build-windows.ps1
```

Output: `dist\Fidel-Windows-v0.5.0.zip`

## 2. Installer .exe
Per-user Inno Setup installer: desktop + Start Menu shortcuts, uninstaller,
user data (`fidel-data\` — keys, memory, history) kept on uninstall.

```powershell
powershell -ExecutionPolicy Bypass -File installer\build-windows.ps1
iscc installer\Fidel.iss
```

Output: `dist\Fidel-Setup-v0.5.0.exe`

## 3. Automatic builds on GitHub
`.github/workflows/release-windows.yml` builds both files on a Windows
runner when you push a `v*` tag or run it manually from the Actions tab.
This is how releases get built without a strong local machine.

## Why not Tauri yet?
A Tauri shell needs the Rust toolchain to build and WebView2 on the user's
machine, and Fidel's server still needs a Node sidecar — so the first
release would be heavier to build and no lighter to run. Portable +
installer first; a Tauri/Android shell can wrap the same local server later.
