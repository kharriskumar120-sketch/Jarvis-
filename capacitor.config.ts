/**
 * Capacitor configuration for packaging the Jarvis Samsung DeX workspace
 * into an installable Android APK.
 *
 * Notice: No external type import from `@capacitor/cli` is required here
 * so TypeScript checks pass cleanly before Capacitor CLI is installed during APK builds.
 */
const config = {
  appId: 'com.harriskumar.jarvis.dex',
  appName: 'Jarvis DeX',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: {
    androidScheme: 'https',
    cleartext: true,
  },
  android: {
    allowMixedContent: true,
    backgroundColor: '#131314',
    captureInput: true,
    webContentsDebuggingEnabled: true,
  },
};

export default config;
