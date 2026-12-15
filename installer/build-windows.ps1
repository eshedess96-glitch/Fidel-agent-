# Builds the portable Windows package: dist\Fidel-Windows\ + Fidel-Windows-v0.5.0.zip
# The package bundles portable Node.js, so end users install nothing.
# Run on Windows:  powershell -ExecutionPolicy Bypass -File installer\build-windows.ps1
# Optional:        -UseSystemNode   (copy node.exe from your installed Node instead of downloading)
param(
  [switch]$UseSystemNode
)
$ErrorActionPreference = "Stop"
$Version = "0.5.0"
$Root = Split-Path -Parent $PSScriptRoot
$Dist = Join-Path $Root "dist"
$AppDir = Join-Path $Dist "Fidel-Windows"
$ZipPath = Join-Path $Dist "Fidel-Windows-v$Version.zip"

try {
  Write-Host "[1/5] Cleaning dist folder..."
  if (Test-Path $Dist) { Remove-Item $Dist -Recurse -Force }
  New-Item -ItemType Directory -Path $AppDir -Force | Out-Null
  New-Item -ItemType Directory -Path (Join-Path $AppDir "runtime") -Force | Out-Null

  Write-Host "[2/5] Copying Fidel app files..."
  foreach ($item in @("src", "scripts", "test", "package.json", "README.md", "BLUEPRINT.md",
                      "LICENSE", "mcp.example.json", ".env.example", "START-FIDEL.bat")) {
    $src = Join-Path $Root $item
    if (-not (Test-Path $src)) { throw "Missing required file: $item" }
    Copy-Item $src -Destination $AppDir -Recurse -Force
  }
  # Never ship secrets or user data
  foreach ($bad in @(".env", "mcp.json", "fidel-data", "eval-results.json")) {
    $p = Join-Path $AppDir $bad
    if (Test-Path $p) { Remove-Item $p -Recurse -Force }
  }

  Write-Host "[3/5] Adding portable Node.js runtime (this download can take a few minutes on slow internet)..."
  $nodeExe = Join-Path $AppDir "runtime\node.exe"
  if ($UseSystemNode) {
    $sysNode = (Get-Command node -ErrorAction Stop).Source
    Copy-Item $sysNode -Destination $nodeExe -Force
  } else {
    $index = Invoke-RestMethod "https://nodejs.org/dist/index.json"
    $lts = $index | Where-Object { $_.lts } | Select-Object -First 1
    if (-not $lts) { throw "Could not find a Node.js LTS release" }
    $ver = $lts.version
    Write-Host "      Node.js LTS $ver"
    $zipUrl = "https://nodejs.org/dist/$ver/node-$ver-win-x64.zip"
    $tmpZip = Join-Path $env:TEMP "node-$ver-win-x64.zip"
    Invoke-WebRequest $zipUrl -OutFile $tmpZip
    $tmpDir = Join-Path $env:TEMP "fidel-node-extract"
    if (Test-Path $tmpDir) { Remove-Item $tmpDir -Recurse -Force }
    Expand-Archive $tmpZip -DestinationPath $tmpDir -Force
    Copy-Item (Join-Path $tmpDir "node-$ver-win-x64\node.exe") -Destination $nodeExe -Force
  }
  if (-not (Test-Path $nodeExe)) { throw "node.exe was not added to the package" }

  Write-Host "[4/5] Verifying package contents..."
  $required = @("START-FIDEL.bat", "runtime\node.exe", "src\server.js", "src\ui.js",
                "src\geezflow.js", "src\mcp.js", "package.json", "README.md")
  foreach ($rel in $required) {
    if (-not (Test-Path (Join-Path $AppDir $rel))) { throw "Package is missing: $rel" }
  }

  Write-Host "[5/5] Creating zip..."
  Compress-Archive -Path $AppDir -DestinationPath $ZipPath -Force
  $sizeMB = [math]::Round((Get-Item $ZipPath).Length / 1MB, 1)
  Write-Host ""
  Write-Host "BUILD OK: $ZipPath ($sizeMB MB)"
  Write-Host "Users unzip it and double-click START-FIDEL.bat. Nothing to install."
}
catch {
  Write-Host ""
  Write-Host "BUILD FAILED: $($_.Exception.Message)"
  exit 1
}
