#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# Jarvis DeX — ZIP-to-APK Conversion Script
# Extracts a Jarvis project .zip, builds web assets, initializes Capacitor Android,
# injects the native MediaRouter TV Mirroring plugin, and compiles app-debug.apk.
# ==============================================================================

ZIP_PATH="${1:-}"
WORK_DIR="${2:-./jarvis-apk-build}"

if [ -n "$ZIP_PATH" ]; then
  if [ ! -f "$ZIP_PATH" ]; then
    echo "Error: ZIP file not found at $ZIP_PATH"
    exit 1
  fi
  echo "==> Extracting $ZIP_PATH into $WORK_DIR ..."
  rm -rf "$WORK_DIR"
  mkdir -p "$WORK_DIR"
  unzip -q "$ZIP_PATH" -d "$WORK_DIR"

  # Handle ZIPs that wrap files inside a single top-level directory
  TOP_DIRS=$(find "$WORK_DIR" -mindepth 1 -maxdepth 1)
  if [ "$(echo "$TOP_DIRS" | wc -l)" -eq 1 ] && [ -d "$TOP_DIRS" ]; then
    cd "$TOP_DIRS"
  else
    cd "$WORK_DIR"
  fi
fi

echo "==> Installing Node dependencies..."
npm install

echo "==> Building Vite production bundle (dist/)..."
npm run build

echo "==> Installing Capacitor Android tooling..."
npm install --no-save @capacitor/core @capacitor/cli @capacitor/android

if [ ! -d "android" ]; then
  echo "==> Generating Capacitor Android project..."
  npx cap add android
fi

echo "==> Syncing dist/ assets into Android..."
npx cap sync android

APP_JAVA_DIR="android/app/src/main/java/com/harriskumar/jarvis/dex"
if [ -d "android-native" ]; then
  echo "==> Injecting JarvisMediaRouterPlugin.kt & MainActivity.kt..."
  mkdir -p "$APP_JAVA_DIR"
  cp android-native/JarvisMediaRouterPlugin.kt "$APP_JAVA_DIR/JarvisMediaRouterPlugin.kt"
  cp android-native/MainActivity.kt "$APP_JAVA_DIR/MainActivity.kt"
fi

BUILD_GRADLE="android/app/build.gradle"
if [ -f "$BUILD_GRADLE" ] && ! grep -q "androidx.mediarouter:mediarouter" "$BUILD_GRADLE"; then
  sed -i '/dependencies {/a \    implementation "androidx.mediarouter:mediarouter:1.7.0"' "$BUILD_GRADLE"
fi

MANIFEST="android/app/src/main/AndroidManifest.xml"
if [ -f "$MANIFEST" ] && ! grep -q "CHANGE_WIFI_MULTICAST_STATE" "$MANIFEST"; then
  sed -i '/<application/i \    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />\n    <uses-permission android:name="android.permission.ACCESS_WIFI_STATE" />\n    <uses-permission android:name="android.permission.CHANGE_WIFI_MULTICAST_STATE" />\n    <uses-permission android:name="android.permission.RECORD_AUDIO" />' "$MANIFEST"
fi

echo "==> Compiling Android Debug APK via Gradle..."
cd android
chmod +x gradlew
./gradlew assembleDebug --no-daemon

APK_OUT="$(pwd)/app/build/outputs/apk/debug/app-debug.apk"
echo "==> Build complete! Installable APK ready at:"
echo "    $APK_OUT"
