# Jarvis DeX — GitHub Lifetime Sync & ZIP-to-APK Guide

## 1. GitHub Lifetime Sync Setup
1. Initialize and push this repository to GitHub:
   ```bash
   git init
   git add .
   git commit -m "feat: Jarvis Samsung DeX workspace + Android TV mirroring bridge"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
2. Every push to `main` or `master` triggers `.github/workflows/build-apk.yml`, which builds `dist/`, syncs Capacitor Android, injects `android-native/JarvisMediaRouterPlugin.kt`, and produces `jarvis-dex-debug-apk` (`app-debug.apk`) under **GitHub Actions -> Artifacts**.

## 2. ZIP-to-APK Local / Termux Conversion
Prerequisites: Node.js 22+, Java 21 (JDK), Android SDK (`ANDROID_HOME`), and `unzip`.

Run directly from a downloaded project `.zip`:
```bash
chmod +x scripts/zip-to-apk.sh
./scripts/zip-to-apk.sh /path/to/jarvis-dex.zip
```
Or inside an already extracted project directory:
```bash
bash scripts/zip-to-apk.sh
```
The compiled installable APK is generated at:
`android/app/build/outputs/apk/debug/app-debug.apk`
