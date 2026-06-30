# Builds a debug APK for local mobile testing.
# Prerequisites: JDK 17+, Android SDK (platform 34 + build-tools), pnpm install done.
param(
  [string]$ApiUrl = "http://192.168.68.101:3001",
  [string]$OutputDir = "$PSScriptRoot\..\artifacts\booking-app\android\app\build\outputs\apk\debug"
)

$ErrorActionPreference = "Stop"
$root = Resolve-Path "$PSScriptRoot\.."
$app = Join-Path $root "artifacts\booking-app"

if (-not $env:JAVA_HOME) {
  # Capacitor Android 8+ requires JDK 21 for compile
  $jdk = Get-ChildItem "C:\Program Files\Microsoft" -Filter "jdk-21*" -Directory -ErrorAction SilentlyContinue |
    Sort-Object Name -Descending | Select-Object -First 1
  if (-not $jdk) {
    $jdk = Get-ChildItem "C:\Program Files\Microsoft" -Filter "jdk*" -Directory -ErrorAction SilentlyContinue |
      Sort-Object Name -Descending | Select-Object -First 1
  }
  if ($jdk) { $env:JAVA_HOME = $jdk.FullName }
}
if (-not $env:ANDROID_HOME) {
  $env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA "Android\Sdk"
}
$env:PATH = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:ANDROID_HOME\cmdline-tools\latest\bin;$env:PATH"

Write-Host "API URL for mobile build: $ApiUrl"
Set-Content -Path (Join-Path $app ".env.mobile") -Value "VITE_API_URL=$ApiUrl" -Encoding utf8

Push-Location $app
try {
  $env:VITE_API_URL = $ApiUrl
  pnpm run cap:build
  if (-not (Test-Path "dist\index.html")) { throw "Vite build failed: dist/index.html missing" }
  npx cap sync android
  Push-Location android
  .\gradlew.bat assembleDebug --no-daemon
  Pop-Location
  $apk = Join-Path $app "android\app\build\outputs\apk\debug\app-debug.apk"
  if (-not (Test-Path $apk)) { throw "APK not found at $apk" }
  $dest = Join-Path $root "Diwan-Stays-debug.apk"
  Copy-Item $apk $dest -Force
  Write-Host ""
  Write-Host "APK ready: $dest"
  Write-Host "Install: adb install -r `"$dest`""
  Write-Host "Ensure API + Postgres are running on this PC and phone is on same Wi-Fi."
} finally {
  Pop-Location
}
